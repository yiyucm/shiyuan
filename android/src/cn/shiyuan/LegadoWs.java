package cn.shiyuan;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.ConnectException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Locale;

/**
 * 阅读 (Legado) 调试 WebSocket 客户端，纯 Java Socket 实现，不依赖 Android / org.json。
 *
 * <p>用法：调用 {@link #start} 连接 {@code ws://host:port/path}（调试端口默认 1123），
 * 握手成功后自动发送 {@code {"key":"...","tag":"..."}}，随后把服务器返回的文本帧
 * 按行回调给 {@link Listener#onLine}。调试是按源 URL 在阅读里查找已保存的源，
 * 因此调用方必须先确保该源已存在于阅读中；本类不会自动推送源。</p>
 */
public final class LegadoWs {

    /** 调试 WebSocket 默认端口（Web 服务端口 + 1）。 */
    public static final int DEFAULT_PORT = 1123;
    /** 连接 / 握手超时（毫秒）。 */
    private static final int CONNECT_TIMEOUT_MS = 4000;
    private static final int MAX_HANDSHAKE_BYTES = 16 * 1024;
    private static final int MAX_FRAME_BYTES = 4 * 1024 * 1024;
    private static final int MAX_MESSAGE_BYTES = 8 * 1024 * 1024;
    private static final String WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    private static final char[] HEX = "0123456789abcdef".toCharArray();
    private static final char[] B64 =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".toCharArray();
    private static final SecureRandom RANDOM = new SecureRandom();

    private LegadoWs() {
    }

    /** 调试会话回调。所有回调都可能来自后台线程（stop() 触发的 closed 除外）。 */
    public interface Listener {
        /** 收到一行调试日志（已去掉行尾 \r / \n，空行不回调）。 */
        void onLine(String line);

        /**
         * 状态变化：connecting → open → closed / error。
         * error 非空时 status 为 error；closed 的 error 为空字符串。
         * 终态（closed / error）只回调一次。
         */
        void onStatus(String status, String error);
    }

    /**
     * 一次调试连接。调用 {@link #stop()} 关闭 socket 并触发 closed 回调。
     * 回调线程：onStatus(connecting/open/closed/error) 与 onLine 通常来自内部线程，
     * stop() 主动停止时 closed 在调用 stop() 的线程上同步回调。
     */
    public static class Session {
        private final Listener listener;
        private final Object lock = new Object();
        private volatile Socket socket;
        private volatile boolean stopped;
        private volatile boolean terminated;
        private volatile String status = "connecting";
        private volatile String error = "";

        Session(Listener listener) {
            this.listener = listener;
        }

        /** 主动停止：幂等。关闭底层 socket，并保证 closed 回调只发出一次。 */
        public void stop() {
            Socket s;
            synchronized (lock) {
                stopped = true;
                s = socket;
                terminateLocked("closed", "");
            }
            closeQuietly(s);
        }

        public String getStatus() {
            return status;
        }

        public String getError() {
            return error;
        }

        private boolean transition(String st, String err) {
            synchronized (lock) {
                if (terminated || stopped) {
                    return false;
                }
                status = st;
                error = err == null ? "" : err;
                callStatus(st, error);
                return true;
            }
        }

        private void terminate(String st, String err) {
            synchronized (lock) {
                terminateLocked(st, err);
            }
        }

        private void terminateLocked(String st, String err) {
            if (terminated) {
                return;
            }
            terminated = true;
            status = st;
            error = err == null ? "" : err;
            callStatus(st, error);
        }

        private void callStatus(String st, String err) {
            if (listener == null) {
                return;
            }
            try {
                listener.onStatus(st, err);
            } catch (Throwable ignored) {
                // 回调异常不能影响连接线程
            }
        }

        private void callLine(String line) {
            if (stopped || terminated || listener == null) {
                return;
            }
            try {
                listener.onLine(line);
            } catch (Throwable ignored) {
            }
        }
    }

    /**
     * 启动一次调试连接，立即返回 Session；连接、握手、收发都在后台守护线程中完成。
     *
     * @param host     主机，可为 127.0.0.1 / 局域网 IP / localhost；也容忍 ws:// 前缀和 host:port
     * @param port     调试端口；<=0 时取 host 内嵌端口，再没有则默认 1123
     * @param path     路径，如 /rssSourceDebug 或 /bookSourceDebug；空则 "/"
     * @param key      调试关键词（书源调试用书名；订阅源无搜索规则时可随便填）
     * @param tag      源 URL（阅读按它查找已保存的源，必须已推送过）
     * @param listener 回调，可为 null（仅丢弃回调，连接仍会建立）
     * @return 会话；参数非法时也会返回 Session，并通过 onStatus("error", ...) 报告
     */
    public static Session start(String host, int port, String path, String key, String tag,
                                Listener listener) {
        Session session = new Session(listener);
        Thread thread = new Thread(new Worker(session, host, port, path, key, tag), "legado-ws");
        thread.setDaemon(true);
        thread.start();
        return session;
    }

    /**
     * 按源类型返回调试路径候选（按优先级）：rss → /rssSourceDebug、/sourceDebug、
     * /bookSourceDebug；book → /bookSourceDebug、/sourceDebug、/rssSourceDebug；
     * 其他 → /sourceDebug。调用方可在上一个路径握手失败后依次尝试。
     */
    public static String[] pathsFor(String type) {
        String t = type == null ? "" : type.trim().toLowerCase(Locale.US);
        if ("book".equals(t)) {
            return new String[]{"/bookSourceDebug", "/sourceDebug", "/rssSourceDebug"};
        }
        if ("rss".equals(t)) {
            return new String[]{"/rssSourceDebug", "/sourceDebug", "/bookSourceDebug"};
        }
        return new String[]{"/sourceDebug"};
    }

    private static final class Worker implements Runnable {
        private final Session session;
        private final String host;
        private final int port;
        private final String path;
        private final String key;
        private final String tag;

        Worker(Session session, String host, int port, String path, String key, String tag) {
            this.session = session;
            this.host = host;
            this.port = port;
            this.path = path;
            this.key = key == null ? "" : key;
            this.tag = tag == null ? "" : tag;
        }

        @Override
        public void run() {
            Session s = session;
            if (!s.transition("connecting", "")) {
                return;
            }
            try {
                String[] hp;
                try {
                    hp = normalizeHostPort(host, port);
                } catch (IllegalArgumentException e) {
                    s.terminate("error", e.getMessage());
                    return;
                }
                String h = hp[0];
                int p = Integer.parseInt(hp[1]);
                if (!isLocalHost(h)) {
                    s.terminate("error", "只允许连接本机 / 局域网地址");
                    return;
                }
                String pth = normalizePath(path);
                if (pth == null) {
                    s.terminate("error", "调试路径无效");
                    return;
                }
                if (s.stopped || s.terminated) {
                    return;
                }
                Socket sock = new Socket();
                s.socket = sock;
                if (s.stopped) {
                    closeQuietly(sock);
                    return;
                }
                sock.connect(new InetSocketAddress(h, p), CONNECT_TIMEOUT_MS);
                if (s.stopped) {
                    closeQuietly(sock);
                    return;
                }
                sock.setTcpNoDelay(true);
                sock.setSoTimeout(CONNECT_TIMEOUT_MS);
                BufferedInputStream in = new BufferedInputStream(sock.getInputStream());
                OutputStream out = sock.getOutputStream();

                byte[] keyBytes = new byte[16];
                RANDOM.nextBytes(keyBytes);
                String wsKey = base64(keyBytes);
                String hostHeader = h.indexOf(':') >= 0 ? "[" + h + "]:" + p : h + ":" + p;
                String request = "GET " + pth + " HTTP/1.1\r\n"
                        + "Host: " + hostHeader + "\r\n"
                        + "Upgrade: websocket\r\n"
                        + "Connection: Upgrade\r\n"
                        + "Sec-WebSocket-Key: " + wsKey + "\r\n"
                        + "Sec-WebSocket-Version: 13\r\n"
                        + "Origin: http://127.0.0.1\r\n"
                        + "\r\n";
                out.write(request.getBytes(StandardCharsets.ISO_8859_1));
                out.flush();

                String head = readHandshake(in);
                validateHandshake(head, wsKey);
                if (s.stopped || s.terminated) {
                    return;
                }
                String hello = "{\"key\":\"" + jsonEscape(key) + "\",\"tag\":\""
                        + jsonEscape(tag) + "\"}";
                sendFrame(out, 0x1, hello.getBytes(StandardCharsets.UTF_8));
                if (s.stopped || s.terminated) {
                    return;
                }
                if (!s.transition("open", "")) {
                    return;
                }
                // 握手后取消读超时，读取循环靠 stop() 关闭 socket 中断
                sock.setSoTimeout(0);
                readLoop(s, in, out);
            } catch (SocketTimeoutException e) {
                if (!s.stopped && !s.terminated) {
                    s.terminate("error", "连接或握手超时（" + (CONNECT_TIMEOUT_MS / 1000) + " 秒）");
                }
            } catch (ConnectException e) {
                if (!s.stopped && !s.terminated) {
                    s.terminate("error", "连接被拒绝：该地址/端口没有服务");
                }
            } catch (UnknownHostException e) {
                if (!s.stopped && !s.terminated) {
                    s.terminate("error", "找不到主机");
                }
            } catch (EOFException e) {
                if (!s.stopped && !s.terminated) {
                    s.terminate("closed", "");
                }
            } catch (IOException e) {
                if (!s.stopped && !s.terminated) {
                    s.terminate("error", brief(safeMessage(e)));
                }
            } catch (Exception e) {
                if (!s.stopped && !s.terminated) {
                    s.terminate("error", brief(safeMessage(e)));
                }
            } finally {
                closeQuietly(s.socket);
            }
        }
    }

    private static String readHandshake(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream(512);
        int matched = 0;
        while (true) {
            if (buf.size() >= MAX_HANDSHAKE_BYTES) {
                throw new IOException("握手响应过长");
            }
            int b = in.read();
            if (b < 0) {
                throw new IOException("握手失败：连接已关闭");
            }
            buf.write(b);
            if (b == '\r') {
                matched = (matched == 2) ? 3 : 1;
            } else if (b == '\n') {
                if (matched == 3) {
                    break;
                }
                matched = (matched == 1) ? 2 : 0;
            } else {
                matched = 0;
            }
        }
        return new String(buf.toByteArray(), StandardCharsets.ISO_8859_1);
    }

    private static void validateHandshake(String head, String wsKey) throws IOException {
        if (head == null || head.isEmpty()) {
            throw new IOException("握手失败：响应为空");
        }
        String[] lines = head.split("\r\n");
        String statusLine = lines.length > 0 ? lines[0].trim() : "";
        int code = parseStatusCode(statusLine);
        if (code != 101) {
            String hint = code == 404 ? "（该路径不是调试通道）" : "";
            throw new IOException("WebSocket 握手失败：" + brief(statusLine) + hint);
        }
        String accept = null;
        for (int i = 1; i < lines.length; i++) {
            String line = lines[i];
            int c = line.indexOf(':');
            if (c <= 0) {
                continue;
            }
            if ("Sec-WebSocket-Accept".equalsIgnoreCase(line.substring(0, c).trim())) {
                accept = line.substring(c + 1).trim();
                break;
            }
        }
        String expected;
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            expected = base64(md.digest((wsKey + WS_GUID)
                    .getBytes(StandardCharsets.ISO_8859_1)));
        } catch (Exception e) {
            throw new IOException("无法校验握手响应（SHA-1 不可用）");
        }
        if (accept == null || !accept.equals(expected)) {
            throw new IOException("WebSocket 握手失败：Sec-WebSocket-Accept 校验不通过");
        }
    }

    private static int parseStatusCode(String statusLine) {
        if (statusLine == null) {
            return -1;
        }
        String[] parts = statusLine.split("\\s+");
        if (parts.length < 2) {
            return -1;
        }
        try {
            return Integer.parseInt(parts[1]);
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    private static void readLoop(Session s, InputStream in, OutputStream out) throws IOException {
        ByteArrayOutputStream text = null;
        while (true) {
            if (s.stopped || s.terminated) {
                return;
            }
            int b0 = in.read();
            if (b0 < 0) {
                s.terminate("closed", "");
                return;
            }
            boolean fin = (b0 & 0x80) != 0;
            int opcode = b0 & 0x0F;
            int b1 = readByte(in);
            boolean masked = (b1 & 0x80) != 0;
            long len = b1 & 0x7F;
            if (len == 126) {
                len = ((long) (readByte(in) & 0xFF) << 8) | (readByte(in) & 0xFF);
            } else if (len == 127) {
                len = 0;
                for (int i = 0; i < 8; i++) {
                    len = (len << 8) | (readByte(in) & 0xFF);
                }
            }
            if (len < 0 || len > MAX_FRAME_BYTES) {
                throw new IOException("收到过大的 WebSocket 帧");
            }
            byte[] mask = null;
            if (masked) {
                mask = new byte[4];
                readFully(in, mask);
            }
            int payloadLen = (int) len;
            byte[] payload = new byte[payloadLen];
            readFully(in, payload);
            if (masked) {
                for (int i = 0; i < payloadLen; i++) {
                    payload[i] = (byte) (payload[i] ^ mask[i & 3]);
                }
            }
            if (opcode >= 0x8 && (!fin || payloadLen > 125)) {
                throw new IOException("WebSocket 控制帧无效");
            }
            switch (opcode) {
                case 0x0:
                    if (text != null) {
                        appendText(text, payload);
                        if (fin) {
                            emitMessage(s, text);
                            text = null;
                        }
                    }
                    break;
                case 0x1:
                    text = new ByteArrayOutputStream();
                    appendText(text, payload);
                    if (fin) {
                        emitMessage(s, text);
                        text = null;
                    }
                    break;
                case 0x2:
                    // 二进制帧不参与日志行输出
                    text = null;
                    break;
                case 0x8:
                    try {
                        sendFrame(out, 0x8, new byte[0]);
                    } catch (IOException ignored) {
                    }
                    s.terminate("closed", "");
                    return;
                case 0x9:
                    try {
                        sendFrame(out, 0xA, payload);
                    } catch (IOException e) {
                        throw new IOException("发送 pong 失败：" + safeMessage(e));
                    }
                    break;
                case 0xA:
                    break;
                default:
                    break;
            }
        }
    }

    private static void appendText(ByteArrayOutputStream buf, byte[] data) throws IOException {
        if (buf.size() + data.length > MAX_MESSAGE_BYTES) {
            throw new IOException("WebSocket 文本消息过大");
        }
        buf.write(data, 0, data.length);
    }

    private static void emitMessage(Session s, ByteArrayOutputStream buf) {
        String text = new String(buf.toByteArray(), StandardCharsets.UTF_8);
        int len = text.length();
        int start = 0;
        for (int i = 0; i < len; i++) {
            char c = text.charAt(i);
            if (c == '\n' || c == '\r') {
                if (i > start) {
                    String line = text.substring(start, i);
                    if (!line.trim().isEmpty()) {
                        s.callLine(line);
                    }
                }
                start = i + 1;
            }
        }
        if (start < len) {
            String line = text.substring(start);
            if (!line.trim().isEmpty()) {
                s.callLine(line);
            }
        }
    }

    private static void sendFrame(OutputStream out, int opcode, byte[] payload) throws IOException {
        int len = payload.length;
        ByteArrayOutputStream buf = new ByteArrayOutputStream(len + 14);
        buf.write(0x80 | (opcode & 0x0F));
        if (len < 126) {
            buf.write(0x80 | len);
        } else if (len <= 0xFFFF) {
            buf.write(0x80 | 126);
            buf.write((len >>> 8) & 0xFF);
            buf.write(len & 0xFF);
        } else {
            buf.write(0x80 | 127);
            for (int i = 7; i >= 0; i--) {
                buf.write((int) (((long) len >>> (8 * i)) & 0xFF));
            }
        }
        byte[] mask = new byte[4];
        RANDOM.nextBytes(mask);
        buf.write(mask, 0, 4);
        for (int i = 0; i < len; i++) {
            buf.write(payload[i] ^ mask[i & 3]);
        }
        out.write(buf.toByteArray());
        out.flush();
    }

    private static int readByte(InputStream in) throws IOException {
        int b = in.read();
        if (b < 0) {
            throw new EOFException();
        }
        return b;
    }

    private static void readFully(InputStream in, byte[] dst) throws IOException {
        int off = 0;
        while (off < dst.length) {
            int n = in.read(dst, off, dst.length - off);
            if (n < 0) {
                throw new EOFException();
            }
            off += n;
        }
    }

    private static String[] normalizeHostPort(String host, int port) {
        String h = host == null ? "" : host.trim();
        int scheme = h.indexOf("://");
        if (scheme >= 0) {
            h = h.substring(scheme + 3);
        }
        int cut = indexOfAny(h, "/?#");
        if (cut >= 0) {
            h = h.substring(0, cut);
        }
        if (h.isEmpty()) {
            h = "127.0.0.1";
        }
        if (h.indexOf('@') >= 0) {
            throw new IllegalArgumentException("主机地址不能包含用户信息");
        }
        String embeddedPort = null;
        if (h.startsWith("[")) {
            int close = h.indexOf(']');
            if (close < 0) {
                throw new IllegalArgumentException("IPv6 地址缺少右括号");
            }
            String rest = h.substring(close + 1);
            h = h.substring(1, close);
            if (!rest.isEmpty()) {
                if (!rest.startsWith(":")) {
                    throw new IllegalArgumentException("主机地址无效");
                }
                embeddedPort = rest.substring(1);
            }
        } else {
            int colon = h.indexOf(':');
            if (colon >= 0 && h.indexOf(':', colon + 1) >= 0) {
                // 裸 IPv6，按原样使用
            } else if (colon >= 0) {
                embeddedPort = h.substring(colon + 1);
                h = h.substring(0, colon);
            }
        }
        int p = port;
        if (p <= 0) {
            if (embeddedPort != null && !embeddedPort.trim().isEmpty()) {
                try {
                    p = Integer.parseInt(embeddedPort.trim());
                } catch (NumberFormatException e) {
                    throw new IllegalArgumentException("端口需为 1–65535 之间的整数");
                }
            } else {
                p = DEFAULT_PORT;
            }
        }
        if (p < 1 || p > 65535) {
            throw new IllegalArgumentException("端口需为 1–65535 之间的整数");
        }
        if (!isValidHostToken(h)) {
            throw new IllegalArgumentException("主机地址无效");
        }
        return new String[]{h, String.valueOf(p)};
    }

    private static String normalizePath(String path) {
        String p = path == null ? "" : path.trim();
        if (p.isEmpty()) {
            return "/";
        }
        if (p.charAt(0) != '/') {
            p = "/" + p;
        }
        for (int i = 0; i < p.length(); i++) {
            char c = p.charAt(i);
            if (c <= 0x20 || c == 0x7F) {
                return null;
            }
        }
        return p;
    }

    private static boolean isLocalHost(String rawHost) {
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
        String[] parts = h.split("\\.", -1);
        boolean ipv4 = parts.length == 4;
        if (ipv4) {
            for (String part : parts) {
                if (part.isEmpty() || part.length() > 3) {
                    ipv4 = false;
                    break;
                }
                for (int i = 0; i < part.length(); i++) {
                    if (part.charAt(i) < '0' || part.charAt(i) > '9') {
                        ipv4 = false;
                        break;
                    }
                }
                if (!ipv4) {
                    break;
                }
            }
        }
        if (ipv4) {
            int a;
            int b;
            try {
                a = Integer.parseInt(parts[0]);
                b = Integer.parseInt(parts[1]);
                if (Integer.parseInt(parts[2]) > 255 || Integer.parseInt(parts[3]) > 255
                        || a > 255 || b > 255) {
                    return false;
                }
            } catch (NumberFormatException e) {
                return false;
            }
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
            return isValidHostToken(h);
        }
        return false;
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

    private static int indexOfAny(String s, String chars) {
        for (int i = 0; i < s.length(); i++) {
            if (chars.indexOf(s.charAt(i)) >= 0) {
                return i;
            }
        }
        return -1;
    }

    private static String jsonEscape(String s) {
        if (s == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder(s.length() + 8);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"':
                    sb.append("\\\"");
                    break;
                case '\\':
                    sb.append("\\\\");
                    break;
                case '\b':
                    sb.append("\\b");
                    break;
                case '\f':
                    sb.append("\\f");
                    break;
                case '\n':
                    sb.append("\\n");
                    break;
                case '\r':
                    sb.append("\\r");
                    break;
                case '\t':
                    sb.append("\\t");
                    break;
                default:
                    if (c < 0x20) {
                        sb.append("\\u");
                        sb.append(HEX[(c >> 12) & 0xF]);
                        sb.append(HEX[(c >> 8) & 0xF]);
                        sb.append(HEX[(c >> 4) & 0xF]);
                        sb.append(HEX[c & 0xF]);
                    } else {
                        sb.append(c);
                    }
                    break;
            }
        }
        return sb.toString();
    }

    private static String base64(byte[] data) {
        StringBuilder sb = new StringBuilder((data.length + 2) / 3 * 4);
        for (int i = 0; i < data.length; i += 3) {
            int b = (data[i] & 0xFF) << 16;
            if (i + 1 < data.length) {
                b |= (data[i + 1] & 0xFF) << 8;
            }
            if (i + 2 < data.length) {
                b |= data[i + 2] & 0xFF;
            }
            sb.append(B64[(b >>> 18) & 63]);
            sb.append(B64[(b >>> 12) & 63]);
            sb.append(i + 1 < data.length ? B64[(b >>> 6) & 63] : '=');
            sb.append(i + 2 < data.length ? B64[b & 63] : '=');
        }
        return sb.toString();
    }

    private static String brief(String s) {
        if (s == null) {
            return "";
        }
        String t = s.replace('\r', ' ').replace('\n', ' ').trim();
        return t.length() > 160 ? t.substring(0, 160) : t;
    }

    private static String safeMessage(Throwable t) {
        if (t == null) {
            return "未知错误";
        }
        String m = t.getMessage();
        if (m == null || m.trim().isEmpty()) {
            return t.getClass().getSimpleName();
        }
        return m;
    }

    private static void closeQuietly(Socket socket) {
        if (socket == null) {
            return;
        }
        try {
            socket.close();
        } catch (IOException ignored) {
        }
    }
}
