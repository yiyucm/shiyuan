package cn.shiyuan;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.ConnectException;
import java.net.HttpURLConnection;
import java.net.MalformedURLException;
import java.net.Proxy;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Semaphore;
import java.util.concurrent.locks.Lock;
import java.util.concurrent.locks.ReentrantReadWriteLock;
import java.util.zip.GZIPInputStream;

/**
 * 同机「阅读」(Legado) Web 服务的 HTTP 客户端。
 *
 * <p>只访问本机 / 局域网地址；所有请求都带 {@code Connection: close}，
 * 不打印也不保存任何 token / 密码。Legado 的 Web 服务默认端口为 1122。</p>
 */
public final class LegadoClient {

    /** 阅读 Web 服务默认端口。 */
    public static final int DEFAULT_PORT = 1122;
    /** 未指定超时时的默认连接 / 读取超时。 */
    public static final int DEFAULT_TIMEOUT_MS = 12000;
    private static final int MAX_BODY_BYTES = 16 * 1024 * 1024;
    /**
     * GET 最大并发数。Legado Web 服务的只读接口可并行，但限制并发，
     * 避免调试 / 列表 / 推送同时发起太多只读请求压垮同机服务。
     */
    private static final int MAX_CONCURRENT_GETS = 3;
    /**
     * 读写锁：GET（只读）共享读锁可并发；POST（写入）独占写锁串行。
     * 使用公平锁，避免持续不断的 GET 饿死排队的 POST。
     */
    private static final ReentrantReadWriteLock IO_LOCK =
            new ReentrantReadWriteLock(true);
    /** GET 并发信号量（公平），与读锁配合把只读并发限制在 MAX_CONCURRENT_GETS。 */
    private static final Semaphore GET_PERMITS =
            new Semaphore(MAX_CONCURRENT_GETS, true);

    private LegadoClient() {
    }

    /** HTTP 请求结果。网络不通时 {@code status == 0} 且 {@code error} 非空。 */
    public static class HttpResult {
        /** 传输成功且 HTTP 状态码为 2xx。 */
        public boolean ok;
        /** HTTP 状态码；网络错误或地址被拒绝时为 0。 */
        public int status;
        /** 响应正文（已按 UTF-8 解码，可能因 gzip 解压而得到）。 */
        public String body;
        /** 失败原因；成功时为空字符串。 */
        public String error;
        /** pushSource 实际成功的端点（例如 /saveRssSource）；其他情况为空字符串。 */
        public String endpoint;

        public HttpResult() {
            body = "";
            error = "";
            endpoint = "";
        }
    }

    /**
     * 规范化主机与端口，返回 {@code http://host:port} 形式的基础地址。
     *
     * <p>支持 {@code http://} / {@code https://} 前缀（会被去掉，统一用 http）、
     * {@code host:port} 内嵌端口、末尾斜杠。host 为空时默认 127.0.0.1，
     * port 为空时默认 1122；显式传入的 port 优先于 host 内嵌端口。
     * IPv6 需写成 {@code [::1]}。</p>
     *
     * @throws IllegalArgumentException 端口不是 1–65535 的整数，或主机含非法字符
     */
    public static String baseUrl(String host, String port) {
        String h = host == null ? "" : host.trim();
        String p = port == null ? "" : port.trim();
        int scheme = h.indexOf("://");
        if (scheme >= 0) {
            String schemeName = h.substring(0, scheme).toLowerCase(Locale.US);
            if (!"http".equals(schemeName) && !"https".equals(schemeName)) {
                // 非 http(s) 前缀不当作协议，下面按普通主机处理会自然失败
                throw new IllegalArgumentException("只支持 http / https 地址");
            }
            h = h.substring(scheme + 3);
        }
        int cut = indexOfAny(h, "/?#");
        if (cut >= 0) {
            h = h.substring(0, cut);
        }
        if (h.indexOf('@') >= 0) {
            throw new IllegalArgumentException("主机地址不能包含用户信息");
        }
        if (h.startsWith("[")) {
            int close = h.indexOf(']');
            if (close < 0) {
                throw new IllegalArgumentException("IPv6 地址缺少右括号");
            }
            String rest = h.substring(close + 1);
            h = h.substring(0, close + 1);
            if (!rest.isEmpty()) {
                if (!rest.startsWith(":")) {
                    throw new IllegalArgumentException("主机地址无效");
                }
                if (p.isEmpty()) {
                    p = rest.substring(1);
                }
            }
        } else {
            int colon = h.indexOf(':');
            if (colon >= 0 && h.indexOf(':', colon + 1) >= 0) {
                throw new IllegalArgumentException("IPv6 地址请用 [::1] 形式");
            }
            if (colon >= 0) {
                if (p.isEmpty()) {
                    p = h.substring(colon + 1);
                }
                h = h.substring(0, colon);
            }
        }
        if (p.isEmpty()) {
            p = String.valueOf(DEFAULT_PORT);
        }
        int n = parsePort(p);
        if (h.isEmpty()) {
            h = "127.0.0.1";
        }
        if (!isValidHostToken(h)) {
            throw new IllegalArgumentException("主机地址无效");
        }
        return "http://" + h + ":" + n;
    }

    /**
     * GET 请求。
     *
     * @param base      基础地址，如 {@code http://127.0.0.1:1122}
     * @param path      以 / 开头的路径
     * @param timeoutMs 连接超时与读超时，均使用该值；<=0 用默认 12000ms
     */
    public static HttpResult get(String base, String path, int timeoutMs) {
        return request(base, path, null, timeoutMs);
    }

    /**
     * POST JSON 请求，Content-Type 固定为 {@code application/json; charset=utf-8}。
     */
    public static HttpResult postJson(String base, String path, String json, int timeoutMs) {
        return request(base, path, json == null ? "" : json, timeoutMs);
    }

    /**
     * 推送单个源。type 为 {@code "rss"} 或 {@code "book"}。
     *
     * <p>依次尝试：
     * rss  → /saveRssSources(数组)、/saveRssSource(单对象)、/saveSources(数组)、/saveSource(单对象)；
     * book → /saveBookSources(数组)、/saveBookSource(单对象)、/saveSources(数组)、/saveSource(单对象)。
     * 成功条件：HTTP 2xx、响应可解析为 JSON 对象、{@code isSuccess} 不为 false、无 {@code errorMsg}。
     * 网络错误时立即停止尝试，不会为剩余端点再等超时。</p>
     *
     * <p>成功时 {@code result.endpoint} 为实际端点；失败时 {@code result.error}
     * 汇总每个端点的失败原因。</p>
     */
    public static HttpResult pushSource(String base, String type, JSONObject source, int timeoutMs) {
        HttpResult out = new HttpResult();
        if (source == null) {
            out.error = "缺少要推送的源";
            return out;
        }
        boolean book = "book".equalsIgnoreCase(type == null ? "" : type.trim());
        if (!book && !"rss".equalsIgnoreCase(type == null ? "" : type.trim())) {
            out.error = "type 只能是 rss 或 book";
            return out;
        }
        String[] paths = book
                ? new String[]{"/saveBookSources", "/saveBookSource", "/saveSources", "/saveSource"}
                : new String[]{"/saveRssSources", "/saveRssSource", "/saveSources", "/saveSource"};
        boolean[] arrayBody = {true, false, true, false};

        StringBuilder tried = new StringBuilder();
        String networkError = null;
        for (int i = 0; i < paths.length; i++) {
            String path = paths[i];
            String payload;
            try {
                payload = arrayBody[i]
                        ? new JSONArray().put(source).toString()
                        : source.toString();
            } catch (Exception e) {
                out.error = "源序列化失败：" + safeMessage(e);
                return out;
            }
            HttpResult r = postJson(base, path, payload, timeoutMs);
            if (r.status == 0) {
                appendTried(tried, path, r.error);
                networkError = r.error;
                break;
            }
            JSONObject json = asObject(r.body);
            if (r.status == 404 || (json == null && looksLikeHtml(r.body))) {
                appendTried(tried, path, "接口不存在");
                continue;
            }
            String errMsg = jsonError(json);
            if (r.ok && json != null && jsonSuccess(json) && errMsg.isEmpty()) {
                out.ok = true;
                out.status = r.status;
                out.body = r.body;
                out.endpoint = path;
                out.error = "";
                return out;
            }
            String reason;
            if (!errMsg.isEmpty()) {
                reason = errMsg;
            } else if (json == null) {
                reason = "响应不是 JSON";
            } else if (!r.ok) {
                reason = "HTTP " + r.status;
            } else {
                reason = "isSuccess=false";
            }
            appendTried(tried, path, reason);
            out.status = r.status;
            out.body = r.body;
        }
        if (networkError != null) {
            out.status = 0;
            out.body = "";
            out.error = "连不上 " + normalizeBase(base) + "：" + networkError
                    + (tried.length() > 0 ? "（已尝试 " + tried + "）" : "");
        } else if (tried.length() == 0) {
            out.error = "没有可尝试的保存接口";
        } else {
            out.error = "所有保存接口都没成功：" + tried;
        }
        return out;
    }

    /**
     * 删除单个源。type 为 {@code "rss"} 或 {@code "book"}，
     * POST 到 /deleteRssSources 或 /deleteBookSources，请求体为只含该源的单元素数组。
     */
    public static HttpResult deleteSource(String base, String type, JSONObject source, int timeoutMs) {
        HttpResult out = new HttpResult();
        if (source == null) {
            out.error = "缺少要删除的源";
            return out;
        }
        boolean book = "book".equalsIgnoreCase(type == null ? "" : type.trim());
        if (!book && !"rss".equalsIgnoreCase(type == null ? "" : type.trim())) {
            out.error = "type 只能是 rss 或 book";
            return out;
        }
        String path = book ? "/deleteBookSources" : "/deleteRssSources";
        String payload;
        try {
            payload = new JSONArray().put(source).toString();
        } catch (Exception e) {
            out.error = "源序列化失败：" + safeMessage(e);
            return out;
        }
        HttpResult r = postJson(base, path, payload, timeoutMs);
        out.status = r.status;
        out.body = r.body;
        if (r.status == 0) {
            out.error = path + "：" + r.error;
            return out;
        }
        JSONObject json = asObject(r.body);
        if (r.status == 404 || (json == null && looksLikeHtml(r.body))) {
            out.error = path + "：接口不存在";
            return out;
        }
        String errMsg = jsonError(json);
        if (r.ok && json != null && jsonSuccess(json) && errMsg.isEmpty()) {
            out.ok = true;
            out.endpoint = path;
            return out;
        }
        String reason;
        if (!errMsg.isEmpty()) {
            reason = errMsg;
        } else if (json == null) {
            reason = "响应不是 JSON";
        } else if (!r.ok) {
            reason = "HTTP " + r.status;
        } else {
            reason = "isSuccess=false";
        }
        out.error = path + "：" + reason;
        return out;
    }

    /**
     * 列出已保存的源，type 为 {@code "rss"} 或 {@code "book"}。
     *
     * <p>GET /getRssSources 或 /getBookSources，兼容顶层数组与 {@code {"data":[...]}}。
     * 任何失败（网络、非 2xx、非 JSON）都返回空列表，不抛异常；
     * 需要区分「空」和「失败」时请直接调用 {@link #get}。</p>
     */
    public static List<JSONObject> listSources(String base, String type, int timeoutMs) {
        List<JSONObject> out = new ArrayList<JSONObject>();
        String typeNorm = type == null ? "" : type.trim();
        String path;
        if ("book".equalsIgnoreCase(typeNorm)) {
            path = "/getBookSources";
        } else if ("rss".equalsIgnoreCase(typeNorm)) {
            path = "/getRssSources";
        } else {
            return out;
        }
        HttpResult r = get(base, path, timeoutMs);
        if (!r.ok || r.body == null) {
            return out;
        }
        String text = r.body.trim();
        if (text.isEmpty()) {
            return out;
        }
        try {
            JSONArray array = null;
            if (text.startsWith("[")) {
                array = new JSONArray(text);
            } else {
                JSONObject obj = asObject(text);
                if (obj != null) {
                    array = obj.optJSONArray("data");
                }
            }
            if (array == null) {
                return out;
            }
            for (int i = 0; i < array.length(); i++) {
                JSONObject item = array.optJSONObject(i);
                if (item != null) {
                    out.add(item);
                }
            }
        } catch (Exception ignored) {
            // 解析失败按空列表处理
        }
        return out;
    }

    /**
     * 判断主机是否为本机 / 局域网地址（允许 127/8、10/8、172.16/12、
     * 192.168/16、169.254/16、::1、fe80::/10、fc00::/7、localhost、*.local
     * 以及不含点的主机名）。
     */
    static boolean isLocalHost(String rawHost) {
        if (rawHost == null) {
            return false;
        }
        String h = rawHost.trim().toLowerCase(Locale.US);
        if (h.startsWith("[") && h.endsWith("]") && h.length() > 2) {
            h = h.substring(1, h.length() - 1);
        }
        if (h.isEmpty()) {
            return false;
        }
        if ("localhost".equals(h) || h.endsWith(".local")) {
            return true;
        }
        if (h.indexOf(':') >= 0) {
            return "::1".equals(h) || h.startsWith("fe80:") || h.startsWith("fc")
                    || h.startsWith("fd");
        }
        if (isIpv4(h)) {
            int[] p = parseIpv4(h);
            if (p == null) {
                return false;
            }
            int a = p[0];
            int b = p[1];
            if (a == 127 || a == 10) {
                return true;
            }
            if (a == 192 && b == 168) {
                return true;
            }
            if (a == 169 && b == 254) {
                return true;
            }
            return a == 172 && b >= 16 && b <= 31;
        }
        if (h.indexOf('.') < 0) {
            // 单标签主机名（局域网 / mDNS 名字）
            return isValidHostToken(h);
        }
        return false;
    }

    /**
     * 统一请求入口，按用途加锁：
     *
     * <ul>
     *   <li>GET（只读）先取 GET 信号量再取读锁：最多 3 个 GET 同时进行，
     *       彼此可重叠，不阻塞其他 GET；</li>
     *   <li>POST（写入）取独占写锁：同一时刻只有一个 POST 进行，且不会与任何
     *       GET 重叠。强一致的互斥保证读写不互相踩；</li>
     *   <li>pushSource 按端点顺序逐个调用 POST，循环本身保持串行顺序。</li>
     * </ul>
     *
     * <p>加锁顺序固定（GET：信号量 → 读锁；POST：写锁），且两者互不反向等待，
     * 不会死锁。锁均为不可中断获取，与原先 {@code synchronized} 的语义一致。</p>
     */
    private static HttpResult request(String base, String path, String jsonBody, int timeoutMs) {
        if (jsonBody == null) {
            GET_PERMITS.acquireUninterruptibly();
            Lock readLock = IO_LOCK.readLock();
            readLock.lock();
            try {
                return execute(base, path, null, timeoutMs);
            } finally {
                readLock.unlock();
                GET_PERMITS.release();
            }
        }
        Lock writeLock = IO_LOCK.writeLock();
        writeLock.lock();
        try {
            return execute(base, path, jsonBody, timeoutMs);
        } finally {
            writeLock.unlock();
        }
    }

    private static HttpResult execute(String base, String path, String jsonBody, int timeoutMs) {
        HttpResult r = new HttpResult();
        int timeout = timeoutMs > 0 ? timeoutMs : DEFAULT_TIMEOUT_MS;
        HttpURLConnection conn = null;
        try {
            String urlText = resolveUrl(base, path);
            URL url = new URL(urlText);
            String protocol = url.getProtocol() == null ? "" : url.getProtocol().toLowerCase(Locale.US);
            if (!"http".equals(protocol) && !"https".equals(protocol)) {
                r.error = "只支持 http / https 地址";
                return r;
            }
            String host = url.getHost();
            if (host == null || host.trim().isEmpty()) {
                r.error = "地址缺少主机名";
                return r;
            }
            if (!isLocalHost(host)) {
                r.error = "只允许访问本机 / 局域网地址";
                return r;
            }
            conn = (HttpURLConnection) url.openConnection(Proxy.NO_PROXY);
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(timeout);
            conn.setReadTimeout(timeout);
            conn.setRequestMethod(jsonBody == null ? "GET" : "POST");
            conn.setRequestProperty("Accept", "application/json");
            conn.setRequestProperty("Connection", "close");
            conn.setRequestProperty("Accept-Encoding", "gzip");
            conn.setRequestProperty("User-Agent", "ShiYuan-LegadoClient");
            if (jsonBody != null) {
                byte[] payload = jsonBody.getBytes(StandardCharsets.UTF_8);
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                conn.setFixedLengthStreamingMode(payload.length);
                OutputStream os = conn.getOutputStream();
                try {
                    os.write(payload);
                    os.flush();
                } finally {
                    try {
                        os.close();
                    } catch (IOException ignored) {
                    }
                }
            }
            int status = conn.getResponseCode();
            r.status = status;
            InputStream in = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
            byte[] raw;
            if (in == null) {
                raw = new byte[0];
            } else {
                try {
                    raw = readAll(in, MAX_BODY_BYTES);
                } finally {
                    try {
                        in.close();
                    } catch (IOException ignored) {
                    }
                }
            }
            String encoding = conn.getContentEncoding();
            if (encoding != null && encoding.toLowerCase(Locale.US).contains("gzip")
                    && raw.length > 0) {
                raw = gunzip(raw);
            }
            String body = new String(raw, StandardCharsets.UTF_8);
            if (!body.isEmpty() && body.charAt(0) == '\uFEFF') {
                body = body.substring(1);
            }
            r.body = body;
            r.ok = status >= 200 && status < 300;
            if (!r.ok) {
                r.error = "HTTP " + status;
            }
        } catch (SocketTimeoutException e) {
            r.error = "请求超时（" + timeout + " 毫秒）";
        } catch (ConnectException e) {
            r.error = "连接被拒绝：该地址/端口没有服务";
        } catch (UnknownHostException e) {
            r.error = "找不到主机";
        } catch (MalformedURLException e) {
            r.error = "地址无效";
        } catch (IOException e) {
            r.error = "网络错误：" + safeMessage(e);
        } catch (Exception e) {
            r.error = "请求失败：" + safeMessage(e);
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Exception ignored) {
                }
            }
        }
        return r;
    }

    private static String resolveUrl(String base, String path) {
        String b = base == null ? "" : base.trim();
        if (b.isEmpty()) {
            b = "http://127.0.0.1:" + DEFAULT_PORT;
        } else if (!b.matches("(?i)^https?://.*")) {
            b = "http://" + b;
        }
        while (b.endsWith("/")) {
            b = b.substring(0, b.length() - 1);
        }
        String p = path == null ? "" : path.trim();
        if (p.isEmpty()) {
            p = "/";
        } else if (!p.startsWith("/")) {
            p = "/" + p;
        }
        return b + p;
    }

    private static String normalizeBase(String base) {
        String b = base == null ? "" : base.trim();
        return b.isEmpty() ? "http://127.0.0.1:" + DEFAULT_PORT : b;
    }

    private static int parsePort(String p) {
        String s = p == null ? "" : p.trim();
        if (!s.matches("\\d{1,5}")) {
            throw new IllegalArgumentException("端口需为 1–65535 之间的整数");
        }
        int n;
        try {
            n = Integer.parseInt(s);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("端口需为 1–65535 之间的整数");
        }
        if (n < 1 || n > 65535) {
            throw new IllegalArgumentException("端口需为 1–65535 之间的整数");
        }
        return n;
    }

    private static boolean isValidHostToken(String h) {
        if (h == null || h.isEmpty()) {
            return false;
        }
        for (int i = 0; i < h.length(); i++) {
            char c = h.charAt(i);
            if (c <= 0x20 || c == 0x7F) {
                return false;
            }
            if (c == '/' || c == '?' || c == '#' || c == '@' || c == '\\'
                    || c == '"' || c == '<' || c == '>' || c == '|'
                    || c == '^' || c == '`' || c == '{' || c == '}') {
                return false;
            }
        }
        return true;
    }

    private static boolean isIpv4(String h) {
        String[] parts = h.split("\\.", -1);
        if (parts.length != 4) {
            return false;
        }
        for (String part : parts) {
            if (part.isEmpty() || part.length() > 3) {
                return false;
            }
            for (int i = 0; i < part.length(); i++) {
                if (part.charAt(i) < '0' || part.charAt(i) > '9') {
                    return false;
                }
            }
        }
        return true;
    }

    private static int[] parseIpv4(String h) {
        String[] parts = h.split("\\.", -1);
        if (parts.length != 4) {
            return null;
        }
        int[] out = new int[4];
        for (int i = 0; i < 4; i++) {
            int n = Integer.parseInt(parts[i]);
            if (n < 0 || n > 255) {
                return null;
            }
            out[i] = n;
        }
        return out;
    }

    private static int indexOfAny(String s, String chars) {
        for (int i = 0; i < s.length(); i++) {
            if (chars.indexOf(s.charAt(i)) >= 0) {
                return i;
            }
        }
        return -1;
    }

    private static byte[] readAll(InputStream in, int limit) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) {
            int remaining = limit - out.size();
            if (remaining <= 0) {
                break;
            }
            out.write(buf, 0, Math.min(n, remaining));
            if (out.size() >= limit) {
                break;
            }
        }
        return out.toByteArray();
    }

    private static byte[] gunzip(byte[] data) throws IOException {
        GZIPInputStream gz = new GZIPInputStream(new ByteArrayInputStream(data));
        try {
            return readAll(gz, MAX_BODY_BYTES);
        } finally {
            try {
                gz.close();
            } catch (IOException ignored) {
            }
        }
    }

    private static JSONObject asObject(String body) {
        if (body == null) {
            return null;
        }
        String s = body.trim();
        if (s.isEmpty() || s.charAt(0) != '{') {
            return null;
        }
        try {
            return new JSONObject(s);
        } catch (Exception e) {
            return null;
        }
    }

    private static boolean looksLikeHtml(String body) {
        if (body == null) {
            return false;
        }
        String s = body.trim().toLowerCase(Locale.US);
        return s.startsWith("<");
    }

    private static boolean jsonSuccess(JSONObject json) {
        if (json == null) {
            return false;
        }
        return !json.has("isSuccess") || json.optBoolean("isSuccess", true);
    }

    private static String jsonError(JSONObject json) {
        if (json == null) {
            return "";
        }
        Object value = json.opt("errorMsg");
        if (value == null || value == JSONObject.NULL) {
            return "";
        }
        String s = String.valueOf(value).trim();
        return "null".equals(s) ? "" : s;
    }

    private static void appendTried(StringBuilder tried, String path, String reason) {
        if (tried.length() > 0) {
            tried.append("；");
        }
        tried.append(path).append("：").append(reason == null ? "" : reason);
    }

    private static String safeMessage(Throwable t) {
        if (t == null) {
            return "未知错误";
        }
        String m = t.getMessage();
        if (m == null || m.trim().isEmpty()) {
            return t.getClass().getSimpleName();
        }
        m = m.replace('\r', ' ').replace('\n', ' ').trim();
        return m.length() > 160 ? m.substring(0, 160) : m;
    }
}
