package cn.shiyuan;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.zip.GZIPOutputStream;

/**
 * LegadoClient 并发纯 Java 测试（不依赖 Android / 真机）：
 * 用本地 HttpServer 验证 GET 可并发且限流、POST 串行、读写互斥、pushSource 端点顺序、
 * gzip 与地址白名单语义未被破坏。
 */
public final class LegadoConcurrencyTest {

    private static final class Metrics {
        int activeGet;
        int activePost;
        int maxGet;
        int maxPost;
        int maxTotal;
        boolean mixed;

        synchronized void enter(boolean get) {
            if (get) {
                activeGet++;
                if (activeGet > maxGet) maxGet = activeGet;
            } else {
                activePost++;
                if (activePost > maxPost) maxPost = activePost;
            }
            int total = activeGet + activePost;
            if (total > maxTotal) maxTotal = total;
            if (activeGet > 0 && activePost > 0) mixed = true;
        }

        synchronized void exit(boolean get) {
            if (get) activeGet--;
            else activePost--;
        }

        synchronized void reset() {
            activeGet = 0;
            activePost = 0;
            maxGet = 0;
            maxPost = 0;
            maxTotal = 0;
            mixed = false;
        }
    }

    private static final Metrics METRICS = new Metrics();
    private static final List<String> PUSH_PATHS =
            Collections.synchronizedList(new ArrayList<String>());
    private static final ExecutorService POOL = Executors.newCachedThreadPool();
    private static String base;
    private static int failures;

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 64);
        ExecutorService serverPool = Executors.newCachedThreadPool();
        server.setExecutor(serverPool);
        server.createContext("/", new Handler());
        server.start();
        base = "http://127.0.0.1:" + server.getAddress().getPort();

        try {
            testGetOverlap();
            testGetCap();
            testWriteSerial();
            testWriteExcludesRead();
            testPushSourceOrder();
            testGzip();
            testLocalOnlyAndErrors();
        } finally {
            server.stop(0);
            serverPool.shutdownNow();
            POOL.shutdownNow();
        }

        if (failures > 0) {
            System.out.println("FAILED: " + failures + " 项断言未通过");
            System.exit(1);
        }
        System.out.println("ALL LEGADO CONCURRENCY TESTS PASSED");
    }

    // 两个 GET 必须能在服务端同时处理（串行总耗时约 2×500ms，重叠约 500ms）。
    private static void testGetOverlap() throws Exception {
        METRICS.reset();
        long start = System.nanoTime();
        Future<LegadoClient.HttpResult> a = POOL.submit(get("/slow-get?ms=500"));
        Future<LegadoClient.HttpResult> b = POOL.submit(get("/slow-get?ms=500"));
        LegadoClient.HttpResult ra = a.get(5, TimeUnit.SECONDS);
        LegadoClient.HttpResult rb = b.get(5, TimeUnit.SECONDS);
        long elapsed = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start);

        check("两个 GET 都成功", ra.ok && rb.ok);
        check("两个 GET 同时在服务端重叠（maxGet=2）", METRICS.maxGet == 2);
        check("两个 500ms GET 总耗时 < 900ms（实际 " + elapsed + "ms）", elapsed < 900);
    }

    // GET 并发上限为 3：6 个 GET 时服务端最多同时 3 个。
    private static void testGetCap() throws Exception {
        METRICS.reset();
        List<Future<LegadoClient.HttpResult>> futures = new ArrayList<Future<LegadoClient.HttpResult>>();
        for (int i = 0; i < 6; i++) {
            futures.add(POOL.submit(get("/cap-get?ms=300")));
        }
        boolean allOk = true;
        for (Future<LegadoClient.HttpResult> f : futures) {
            allOk &= f.get(8, TimeUnit.SECONDS).ok;
        }
        check("6 个 GET 都成功", allOk);
        check("GET 最大并发 <= 3（实际 " + METRICS.maxGet + "）",
                METRICS.maxGet <= 3 && METRICS.maxGet >= 2);
    }

    // 两个 POST 必须串行：服务端最多同时 1 个 POST。
    private static void testWriteSerial() throws Exception {
        METRICS.reset();
        long start = System.nanoTime();
        Future<LegadoClient.HttpResult> a = POOL.submit(post("/slow-post?ms=350"));
        Future<LegadoClient.HttpResult> b = POOL.submit(post("/slow-post?ms=350"));
        LegadoClient.HttpResult ra = a.get(5, TimeUnit.SECONDS);
        LegadoClient.HttpResult rb = b.get(5, TimeUnit.SECONDS);
        long elapsed = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start);

        check("两个 POST 都成功", ra.ok && rb.ok);
        check("POST 最大并发为 1（实际 " + METRICS.maxPost + "）", METRICS.maxPost == 1);
        check("两个 350ms POST 串行总耗时 >= 650ms（实际 " + elapsed + "ms）", elapsed >= 650);
    }

    // POST 进行中发起的 GET 必须等 POST 结束：读写不重叠，且 POST 不被 GET 打断。
    private static void testWriteExcludesRead() throws Exception {
        METRICS.reset();
        long start = System.nanoTime();
        Future<LegadoClient.HttpResult> w = POOL.submit(post("/slow-post?ms=400"));
        Thread.sleep(100);
        Future<LegadoClient.HttpResult> r = POOL.submit(get("/slow-get?ms=400"));
        LegadoClient.HttpResult rw = w.get(5, TimeUnit.SECONDS);
        LegadoClient.HttpResult rr = r.get(5, TimeUnit.SECONDS);
        long elapsed = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start);

        check("POST 与 GET 都成功", rw.ok && rr.ok);
        check("读写从未同时进行", !METRICS.mixed);
        check("任意时刻总并发为 1（实际 maxTotal=" + METRICS.maxTotal + "）",
                METRICS.maxTotal == 1);
        check("400ms POST + 400ms GET 串行总耗时 >= 750ms（实际 " + elapsed + "ms）",
                elapsed >= 750);
    }

    // pushSource 按端点顺序逐个尝试，成功端点与请求顺序一致。
    private static void testPushSourceOrder() throws Exception {
        PUSH_PATHS.clear();
        JSONObject source = new JSONObject();
        source.put("bookSourceUrl", "http://example.invalid");
        source.put("bookSourceName", "test");
        LegadoClient.HttpResult r =
                LegadoClient.pushSource(base + "/push", "rss", source, 3000);

        check("pushSource 最终成功", r.ok);
        check("pushSource 命中第 3 个端点 /saveSources（实际 " + r.endpoint + "）",
                "/saveSources".equals(r.endpoint));
        check("pushSource 端点顺序保持（实际 " + PUSH_PATHS + "）",
                PUSH_PATHS.equals(Arrays.asList(
                        "/saveRssSources", "/saveRssSource", "/saveSources")));
    }

    // gzip 响应仍能正确解压。
    private static void testGzip() {
        LegadoClient.HttpResult r = LegadoClient.get(base, "/gzip", 3000);
        check("gzip 响应解压成功", r.ok && "{\"gz\":true}".equals(r.body));
    }

    // 非本机 / 局域网地址仍被拒绝，连接被拒绝仍返回 status=0 与原有文案。
    private static void testLocalOnlyAndErrors() {
        LegadoClient.HttpResult r = LegadoClient.get("http://example.com:80", "/", 500);
        check("非局域网地址被拒绝", !r.ok && r.status == 0
                && "只允许访问本机 / 局域网地址".equals(r.error));

        LegadoClient.HttpResult r2 = LegadoClient.get("http://127.0.0.1:1", "/", 500);
        check("连接被拒绝返回 status=0 与原有文案", !r2.ok && r2.status == 0
                && r2.error != null && r2.error.startsWith("连接被拒绝"));
    }

    private static Callable<LegadoClient.HttpResult> get(final String url) {
        // 故意传完整 base + path：LegadoClient.resolveUrl 会原样拼接
        return new Callable<LegadoClient.HttpResult>() {
            @Override
            public LegadoClient.HttpResult call() {
                return LegadoClient.get(base, url, 5000);
            }
        };
    }

    private static Callable<LegadoClient.HttpResult> post(final String url) {
        return new Callable<LegadoClient.HttpResult>() {
            @Override
            public LegadoClient.HttpResult call() {
                return LegadoClient.postJson(base, url, "{}", 5000);
            }
        };
    }

    private static void check(String name, boolean ok) {
        System.out.println((ok ? "PASS  " : "FAIL  ") + name);
        if (!ok) {
            failures++;
        }
    }

    private static final class Handler implements HttpHandler {
        @Override
        public void handle(HttpExchange ex) throws IOException {
            String path = ex.getRequestURI().getPath();
            String query = ex.getRequestURI().getRawQuery();
            boolean isGet = "GET".equalsIgnoreCase(ex.getRequestMethod());
            if (path.startsWith("/push/")) {
                PUSH_PATHS.add(path.substring("/push".length()));
            }
            METRICS.enter(isGet);
            try {
                int ms = 0;
                if (query != null && query.startsWith("ms=")) {
                    ms = Integer.parseInt(query.substring(3));
                }
                if (ms > 0) {
                    try {
                        Thread.sleep(ms);
                    } catch (InterruptedException ignored) {
                        Thread.currentThread().interrupt();
                    }
                }
                if ("/slow-get".equals(path) || "/cap-get".equals(path)
                        || "/slow-post".equals(path)) {
                    respond(ex, 200, "{}", null);
                } else if ("/gzip".equals(path)) {
                    respond(ex, 200, "{\"gz\":true}", "gzip");
                } else if ("/push/saveRssSources".equals(path)) {
                    respond(ex, 404, "not found", null);
                } else if ("/push/saveRssSource".equals(path)) {
                    respond(ex, 200, "{\"isSuccess\":false,\"errorMsg\":\"bad\"}", null);
                } else if ("/push/saveSources".equals(path)) {
                    respond(ex, 200, "{\"isSuccess\":true}", null);
                } else {
                    respond(ex, 404, "not found", null);
                }
            } finally {
                METRICS.exit(isGet);
            }
        }

        private static void respond(HttpExchange ex, int status, String body, String encoding)
                throws IOException {
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            if ("gzip".equals(encoding)) {
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                GZIPOutputStream gz = new GZIPOutputStream(bos);
                gz.write(bytes);
                gz.close();
                bytes = bos.toByteArray();
                ex.getResponseHeaders().set("Content-Encoding", "gzip");
            }
            ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
            ex.sendResponseHeaders(status, bytes.length);
            OutputStream os = ex.getResponseBody();
            os.write(bytes);
            os.close();
        }
    }
}
