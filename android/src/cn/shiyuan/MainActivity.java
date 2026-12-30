package cn.shiyuan;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.Dialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.DialogInterface;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.InputType;
import android.text.SpannableStringBuilder;
import android.text.TextWatcher;
import android.text.TextUtils;
import android.text.style.ForegroundColorSpan;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

public class MainActivity extends Activity {
    private static final int MAX_FETCH_BYTES = 16 * 1024 * 1024;
    private static final String DEFAULT_UA = "Mozilla/5.0 (Linux; Android 12; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

    private static final class Field {
        final String label, key, kind;
        Field(String label, String key, String kind) { this.label = label; this.key = key; this.kind = kind; }
    }

    private static final Field[] RSS_BASIC = {
        new Field("源名称", "sourceName", "name"),
        new Field("源 URL", "sourceUrl", "url"),
        new Field("图标", "sourceIcon", "image"),
        new Field("源分组", "sourceGroup", "text"),
        new Field("源注释", "sourceComment", "text"),
        new Field("分类 URL", "sortUrl", "category"),
        new Field("登录 URL", "loginUrl", "url"),
        new Field("登录 UI", "loginUi", "text"),
        new Field("登录检查 JS", "loginCheckJs", "js"),
        new Field("封面解密", "coverDecodeJs", "js"),
        new Field("请求头", "header", "header"),
        new Field("变量说明", "variableComment", "text")
    };
    private static final Field[] RSS_LIST = {
        new Field("列表规则", "ruleArticles", "list"),
        new Field("列表下一页规则", "ruleNextPage", "next"),
        new Field("标题规则", "ruleTitle", "title"),
        new Field("时间规则", "rulePubDate", "date"),
        new Field("描述规则", "ruleDescription", "desc"),
        new Field("图片 URL 规则", "ruleImage", "image"),
        new Field("链接规则", "ruleLink", "link")
    };
    private static final Field[] RSS_WEBVIEW = {
        new Field("内容规则", "ruleContent", "content")
    };
    private static final Field[] RSS_ADVANCED = {
        new Field("样式", "style", "text"),
        new Field("注入 JS", "injectJs", "js"),
        new Field("内容白名单", "contentWhitelist", "text"),
        new Field("内容黑名单", "contentBlacklist", "text"),
        new Field("URL 规则", "urlRule", "text")
    };
    private static final Field[] BOOK_BASIC = {
        new Field("源名称", "bookSourceName", "text"),
        new Field("源 URL", "bookSourceUrl", "url"),
        new Field("源分组", "bookSourceGroup", "text"),
        new Field("源注释", "bookSourceComment", "text"),
        new Field("请求头", "header", "header")
    };
    private static final Field[] BOOK_SEARCH = {
        new Field("搜索地址", "searchUrl", "searchUrl"),
        new Field("书籍列表", "ruleSearch.bookList", "list"),
        new Field("书名", "ruleSearch.name", "title"),
        new Field("作者", "ruleSearch.author", "title"),
        new Field("分类", "ruleSearch.kind", "title"),
        new Field("字数", "ruleSearch.wordCount", "title"),
        new Field("最新章节", "ruleSearch.lastChapter", "title"),
        new Field("简介", "ruleSearch.intro", "desc"),
        new Field("封面", "ruleSearch.coverUrl", "image"),
        new Field("书籍链接", "ruleSearch.bookUrl", "link")
    };
    private static final Field[] BOOK_EXPLORE = {
        new Field("发现地址", "exploreUrl", "exploreUrl"),
        new Field("书籍列表", "ruleExplore.bookList", "list"),
        new Field("书名", "ruleExplore.name", "title"),
        new Field("作者", "ruleExplore.author", "title"),
        new Field("封面", "ruleExplore.coverUrl", "image"),
        new Field("书籍链接", "ruleExplore.bookUrl", "link")
    };
    private static final Field[] BOOK_INFO = {
        new Field("书名", "ruleBookInfo.name", "title"),
        new Field("作者", "ruleBookInfo.author", "title"),
        new Field("分类", "ruleBookInfo.kind", "title"),
        new Field("简介", "ruleBookInfo.intro", "desc"),
        new Field("封面", "ruleBookInfo.coverUrl", "image"),
        new Field("最新章节", "ruleBookInfo.lastChapter", "title"),
        new Field("目录地址", "ruleBookInfo.tocUrl", "link")
    };
    private static final Field[] BOOK_TOC = {
        new Field("章节列表", "ruleToc.chapterList", "list"),
        new Field("章节名", "ruleToc.chapterName", "title"),
        new Field("章节链接", "ruleToc.chapterUrl", "link"),
        new Field("目录下一页", "ruleToc.nextTocUrl", "next")
    };
    private static final Field[] BOOK_CONTENT = {
        new Field("正文内容", "ruleContent.content", "content"),
        new Field("正文下一页", "ruleContent.nextContentUrl", "next"),
        new Field("图片解密", "ruleContent.imageDecode", "js"),
        new Field("Web Js", "ruleContent.webJs", "js")
    };

    private static final String[] RSS_TABS = {"basic", "list", "webview", "advanced"};
    private static final String[] RSS_TAB_NAMES = {"基本", "列表", "正文", "高级"};
    private static final String[] BOOK_TABS = {"basic", "search", "explore", "info", "toc", "content"};
    private static final String[] BOOK_TAB_NAMES = {"基本", "搜索", "发现", "详情", "目录", "正文"};

    private final Handler ui = new Handler(Looper.getMainLooper());
    private SharedPreferences prefs;
    private LinearLayout root, banner, nav, split;
    private FrameLayout webContainer, panelContainer;
    private View splitDivider;
    private EditText urlInput;
    private TextView topStatus, bannerText, webPlaceholder, appTitle;
    private WebView webView;
    private ProgressBar webProgress;
    private TextView navSettings, navEdit, navDebug, navPrev, navNext;

    private final Map<String, String> rssRules = new LinkedHashMap<>();
    private final Map<String, String> bookRules = new LinkedHashMap<>();
    private String mode = "rss";
    private String group = "basic";
    private boolean enabled = true, singleUrl = false, cookieJar = true, enableJs = false, loadBase = true;
    private String previewMode = "snap", fetchMode = "static";
    private boolean interact = true, allowJump = true, inspectOn = true, safePick = false;
    private static final String[][] AD_PRESETS = {
            {"Google AdSense", "ins.adsbygoogle"},
            {".adsbygoogle", ".adsbygoogle"},
            {"DoubleClick iframe", "iframe[src*=\"doubleclick.net\"]"},
            {"Google 广告 iframe", "iframe[src*=\"googlesyndication.com\"]"},
            {"以 ad- 开头的 id", "[id^=\"ad-\"]"},
            {"advert 类", "[class*=\"advert\"]"},
            {"sponsor 类", "[class*=\"sponsor\"]"},
            {"常见弹窗容器", ".modal, .popup, .overlay"}
    };
    private enum PickPurpose { RULE, AD }
    private PickPurpose pickPurpose = PickPurpose.RULE;
    private String pickReturnPanel = "edit";
    private boolean adBlock = true;
    private boolean adPreviewShown = false;
    private final AdRuleStore adRules = new AdRuleStore();
    private final List<String> adKeep = new ArrayList<>();
    private final Set<String> adPausedHosts = new HashSet<>();
    /** 命中数按规则稳定 id 记录；诊断按 host 记录，避免全站/个站同选择器或切换站点时串用。 */
    private final Map<String, Integer> adHits = new HashMap<>();
    private String adHitsHost = "";
    private final Map<String, String> adLastDiag = new HashMap<>();
    private String adCategoryTab = "all";
    private int adConfigVersion = 0;
    private int adApplyGen = 0;
    private final Runnable adApplyTask = () -> runScheduledAdApply();
    private LinearLayout adRulesHost = null;
    private LinearLayout settingsRoot = null;
    private TextView adDiagView = null;
    private ScrollView adRulesInnerScroll = null;
    private int adRulesInnerScrollY = 0;
    private final Map<String, TextView> adRuleViews = new HashMap<>();
    private Switch adBlockSwitch = null;
    private Switch adPausedSwitch = null;
    private EditText adKeepEdit = null;
    private boolean adUiSyncing = false;
    private final List<String> capturedMedia = java.util.Collections.synchronizedList(new ArrayList<>());
    private volatile boolean captureMedia = false;
    private String host = "127.0.0.1", port = "1122", wsPort = "";
    private float splitRatio = 0.5f;
    private String currentUrl = "", baseUrl = "", charset = "utf-8", pageTitle = "";
    private int pageBytes = 0;
    private static final int MAX_TABS = 8;
    private final List<WebTab> tabs = new ArrayList<>();
    private int tabIndex = -1;
    private WebViewClient tabClient;
    private WebChromeClient tabChrome;
    private static final class WebTab {
        WebView view;
        String url = "", baseUrl = "", title = "", charset = "utf-8", status = "";
        int bytes = 0, seq = 0;
        int docSeq = 0;
        String adAppliedKey = "";
        boolean loading = false;
        boolean frozen = false;
    }
    private String panel = "home";
    private boolean activityResumed = false;
    private boolean startupFailed = false;
    private boolean inspectorFull = false;

    private String pendingKey = null, pendingKind = null, pendingLabel = null;
    private int pendingExtraIndex = -1;
    private boolean picking = false;
    private JSONObject pickInfo = null;
    private JSONObject kit = defaultKit();
    private String bridgeJs = null;
    private final Map<String, Map<String, String>> capturedReqHeaders = new ConcurrentHashMap<>();
    private boolean bridgeInjected = false;
    private boolean bridgeLoading = false;
    private int bridgeGen = 0;
    private final Set<String> bridgeModules = new HashSet<>();
    private final Set<String> bridgeModuleLoading = new HashSet<>();
    private final Map<String, List<Runnable>> bridgeModuleWaiters = new HashMap<>();
    private final Set<Integer> treeExpanded = new HashSet<>();
    private final List<Runnable> bridgeReadyWaiters = new ArrayList<>();
    private StringBuilder debugLogText = new StringBuilder();
    private TextView debugLogView = null, debugStatusView = null, readStatusView = null;
    private final List<JSONObject> mgrSources = new ArrayList<>();
    private LinearLayout mgrListBox = null;
    private String mgrType = "rss";
    private String mgrSearch = "";
    private boolean mgrLoading = false;
    private String debugType = null, debugKey = "", debugPane = "debug";
    private LegadoWs.Session debugSession = null;
    private ScrollView debugLogScroll = null;
    private String debugStatusText = "未连接";
    private boolean legadoConnected = false;
    private boolean legadoProbing = false;
    private int debugBookCount = 0, debugRssCount = 0;
    private Boolean debugWsOpen = null;
    private Button debugStartButton = null, debugStopButton = null, readConnectButton = null;
    private Button debugHealthButton = null;
    private volatile boolean healthRunning = false;
    private volatile int healthGen = 0;
    private long healthStartedAt = 0L, healthChainStartedAt = 0L;
    private volatile long healthLastLogAt = 0L;
    private volatile LegadoWs.Session healthSession = null;
    private volatile SourceHealth.LogParser healthParser = null;
    private int healthOkCount = 0, healthWarnCount = 0, healthFailCount = 0;
    private static final long HEALTH_IDLE_TIMEOUT_MS = 20000L;
    private static final long HEALTH_TOTAL_TIMEOUT_MS = 120000L;
    private final Runnable healthWatchdog = () -> watchHealth();
    private final Map<String, TextView> kitStats = new HashMap<>();
    private final Map<String, TextView> rulePreviewViews = new HashMap<>();
    private final List<Field> rulePreviewFields = new ArrayList<>();
    private int rulePreviewGen = 0;
    /** 编辑页字段行与滚动位置（增量更新时只替换对应行）。 */
    private ScrollView fieldsScroll = null;
    private int editScrollY = 0;
    private LinearLayout editRoot = null;
    private LinearLayout editFieldsBox = null;
    private final Map<String, View> editFieldRows = new HashMap<>();
    private TextView kitHeaderStatusView = null;
    private ScrollView settingsScroll = null;
    private int settingsScrollY = 0;
    private boolean scrollKit = false;
    private volatile int selfCheckGen = 0;
    private volatile CountDownLatch selfCheckLatch = null;
    private AlertDialog selfCheckProgress = null;
    private static final long SELF_CHECK_JS_TIMEOUT_MS = 8000L;

    private static final class NavItem {
        ImageView icon;
        TextView label, hint;
    }

    private final class JsBridge {
        @JavascriptInterface
        public void onPick(String json) {
            runOnUiThread(() -> {
                if (pendingKey == null) return;
                fetchPickInfo();
            });
        }
        @JavascriptInterface
        public void onToast(String msg) {
            runOnUiThread(() -> toast(String.valueOf(msg)));
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        try {
            super.onCreate(savedInstanceState);
            CrashLogger.install(this);
            prefs = getSharedPreferences("shiyuan", MODE_PRIVATE);
            setContentView(R.layout.activity_main);
            root = findViewById(R.id.root);
            banner = findViewById(R.id.banner);
            bannerText = findViewById(R.id.bannerText);
            nav = findViewById(R.id.nav);
            panelContainer = findViewById(R.id.panelContainer);
            urlInput = findViewById(R.id.urlInput);
            topStatus = findViewById(R.id.topStatus);
            webPlaceholder = findViewById(R.id.webPlaceholder);
            appTitle = findViewById(R.id.appTitle);
            webContainer = findViewById(R.id.webContainer);
            split = findViewById(R.id.split);
            splitDivider = findViewById(R.id.splitDivider);
            webView = findViewById(R.id.webView);
            webProgress = findViewById(R.id.webProgress);
            WebTab firstTab = new WebTab();
            firstTab.view = webView;
            tabs.add(firstTab);
            tabIndex = 0;
            findViewById(R.id.bannerCancel).setOnClickListener(v -> cancelPick());
            findViewById(R.id.goBtn).setOnClickListener(v -> { loadUrl(urlInput.getText().toString(), true); showWeb(); });
            urlInput.setOnEditorActionListener((v, actionId, event) -> {
                if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE) {
                    loadUrl(urlInput.getText().toString(), true);
                    showWeb();
                    return true;
                }
                return false;
            });
            setupWebView();
            setupNav();
            loadSettings();
            setupDivider();
            loadState();
            if (!currentUrl.isEmpty()) urlInput.setText(currentUrl);
            showHome();
        } catch (Throwable t) {
            startupFailed = true;
            Log.e("ShiYuan", "启动失败", t);
            String previous = CrashLogger.readCrash();
            CrashLogger.writeCrash(Thread.currentThread(), t);
            showStartupError(t, previous);
            return;
        }
        showLastCrashIfAny();
    }

    /** 启动失败时用纯代码创建错误页，尽量不依赖布局和资源，方便截图定位。 */
    private void showStartupError(Throwable t, String previousCrash) {
        try {
            StringBuilder sb = new StringBuilder();
            sb.append("拾源启动失败\n\n");
            sb.append("异常类型: ").append(t == null ? "未知" : t.getClass().getName()).append('\n');
            String msg = t == null ? null : t.getMessage();
            sb.append("异常信息: ").append(msg == null || msg.isEmpty() ? "（无）" : msg).append("\n\n");
            sb.append("—— 本次堆栈（前 80 行）——\n");
            sb.append(CrashLogger.format(t, 80));
            String current = CrashLogger.readCrash();
            if (previousCrash != null && !previousCrash.trim().isEmpty()
                    && !isKnownFixedCrash(previousCrash)
                    && (current.isEmpty() || !previousCrash.equals(current))) {
                sb.append("\n\n—— 上次崩溃记录 ——\n");
                sb.append(limitLines(previousCrash, 60));
            }
            sb.append("\n\n崩溃记录文件:\n").append(CrashLogger.crashPath());
            sb.append("\n\n请把屏幕截图发给开发者");

            ScrollView sv = new ScrollView(this);
            sv.setBackgroundColor(0xFF1B1B1B);
            sv.setFillViewport(true);
            TextView tv = new TextView(this);
            tv.setText(sb.toString());
            tv.setTextColor(0xFFE8E8E8);
            tv.setTextSize(12);
            tv.setTypeface(Typeface.MONOSPACE);
            tv.setTextIsSelectable(true);
            int pad = Math.round(getResources().getDisplayMetrics().density * 16f);
            tv.setPadding(pad, pad, pad, pad);
            sv.addView(tv, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT));
            try {
                setContentView(sv);
            } catch (Throwable showError) {
                Log.e("ShiYuan", "显示错误页失败", showError);
            }
        } catch (Throwable showError) {
            try { Log.e("ShiYuan", "构造错误页失败", showError); } catch (Throwable ignored) {}
        }
    }

    private static boolean isKnownFixedCrash(String text) {
        return text != null && text.contains("FrameLayout cannot be cast to android.widget.LinearLayout");
    }

    /** 上次运行留下崩溃记录时，在正常启动后弹窗展示；首次正常启动不会弹窗。 */
    private void showLastCrashIfAny() {
        try {
            if (!CrashLogger.hasCrash()) return;
            String text = CrashLogger.readCrash();
            if (text == null || text.trim().isEmpty()) {
                CrashLogger.clearCrash();
                return;
            }
            if (isKnownFixedCrash(text)) {
                CrashLogger.clearCrash();
                return;
            }
            TextView tv = new TextView(this);
            tv.setText("文件: " + CrashLogger.crashPath() + "\n\n" + limitLines(text, 200));
            tv.setTextSize(11);
            tv.setTypeface(Typeface.MONOSPACE);
            tv.setTextColor(0xFFE8E8E8);
            tv.setBackgroundColor(0xFF141414);
            tv.setTextIsSelectable(true);
            int pad = dp(12);
            tv.setPadding(pad, pad, pad, pad);
            ScrollView sv = new ScrollView(this);
            sv.addView(tv);
            new AlertDialog.Builder(this)
                .setTitle("上次启动崩溃记录")
                .setView(sv)
                .setPositiveButton("知道了", (d, w) -> CrashLogger.clearCrash())
                .setNegativeButton("保留", null)
                .show();
        } catch (Throwable t) {
            try { Log.e("ShiYuan", "显示上次崩溃记录失败", t); } catch (Throwable ignored) {}
        }
    }

    private static String limitLines(String s, int maxLines) {
        if (s == null) return "";
        String[] lines = s.split("\\r?\\n");
        if (lines.length <= maxLines) return s;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < maxLines; i++) {
            if (i > 0) sb.append('\n');
            sb.append(lines[i]);
        }
        sb.append("\n…（还有 ").append(lines.length - maxLines).append(" 行）");
        return sb.toString();
    }

    private JSONObject defaultKit() {
        try {
            JSONObject k = new JSONObject();
            k.put("types", new JSONArray().put("image"));
            k.put("pages", 0);
            k.put("episodes", false);
            k.put("textFirstPageOnly", true);
            k.put("httpsImg", true);
            k.put("hud", true);
            k.put("sel", new JSONObject());
            k.put("attr", new JSONObject());
            k.put("extra", new JSONArray());
            k.put("videoUrl", "");
            k.put("follow", new JSONObject().put("jump", 1).put("line", 1).put("auto", true));
            return k;
        } catch (Exception e) { return new JSONObject(); }
    }

    private int dp(int v) { return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics())); }
    private int color(int id) { return getResources().getColor(id); }
    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }
    private void setStatus(String s) { topStatus.setText(s); }
    private Map<String, String> rules() { return "book".equals(mode) ? bookRules : rssRules; }

    private void setupWebView() {
        tabClient = new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleWebNavigation(view, url);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (picking && view == webView) return true;
                if (request == null || !request.isForMainFrame()) return false;
                String url = request.getUrl() == null ? null : request.getUrl().toString();
                if (!interact || !allowJump) {
                    if (view == webView) toast("交互模式或网页跳转已关闭");
                    return true;
                }
                String method = request.getMethod();
                if (method != null && !"GET".equalsIgnoreCase(method)) return false;
                return handleWebNavigation(view, url);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                try {
                    if (request != null && request.getUrl() != null) {
                        String u = request.getUrl().toString();
                        if (captureMedia && isMediaUrl(u) && !capturedMedia.contains(u)) {
                            capturedMedia.add(u);
                        }
                        if (!request.isForMainFrame() && u.matches("(?i).*\\.(?:jpg|jpeg|png|gif|webp|svg|ico|css|js|woff2?|ttf|eot|mp4|m4v|webm|flv|m3u8)(?:[?#].*)?$")) return null;
                        String host = hostOf(u).toLowerCase(Locale.US);
                        Map<String, String> hs = request.getRequestHeaders();
                        if (!host.isEmpty() && hs != null && !hs.isEmpty()) {
                            Map<String, String> lower = new LinkedHashMap<>();
                            for (Map.Entry<String, String> e : hs.entrySet()) {
                                if (e.getKey() == null || e.getValue() == null) continue;
                                String lk = e.getKey().toLowerCase(Locale.US);
                                if (skipCapturedHeader(lk)) continue;
                                lower.put(lk, e.getValue());
                            }
                            if (request.isForMainFrame()) {
                                capturedReqHeaders.put(host, lower);
                            } else {
                                Map<String, String> cur = capturedReqHeaders.get(host);
                                if (cur == null) {
                                    cur = new LinkedHashMap<>();
                                    Map<String, String> prev = capturedReqHeaders.putIfAbsent(host, cur);
                                    if (prev != null) cur = prev;
                                }
                                synchronized (cur) {
                                    for (Map.Entry<String, String> e : lower.entrySet()) {
                                        String k = e.getKey();
                                        if (k == null || skipCapturedHeader(k) || cur.containsKey(k)) continue;
                                        cur.put(k, e.getValue());
                                    }
                                }
                            }
                        }
                    }
                } catch (Exception ignored) {}
                return null;
            }
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                WebTab tab = tabFor(view);
                if (tab == null) return;
                tab.docSeq++;
                tab.adAppliedKey = "";
                tab.loading = true;
                tab.status = "加载中…";
                updateTabUrl(tab, url);
                if (view == webView) {
                    adApplyGen++;
                    adPreviewShown = false;
                    adHits.clear();
                    adHitsHost = "";
                    adLastDiag.remove(currentHost());
                    updateAdDiagView();
                    updateAdRuleHitViews();
                    resetBridgeState();
                    webProgress.setVisibility(View.VISIBLE);
                    webPlaceholder.setVisibility(View.GONE);
                    setStatus("加载中…");
                }
            }
            @Override public void onPageCommitVisible(WebView view, String url) {
                if (view == webView && adBlock) scheduleAdApply();
            }
            @Override public void onPageFinished(WebView view, String url) {
                WebTab tab = tabFor(view);
                if (tab == null) return;
                tab.loading = false;
                String u = view.getUrl();
                updateTabUrl(tab, u != null && !u.isEmpty() ? u : url);
                tab.title = view.getTitle() == null ? "" : view.getTitle();
                tab.status = tabStatus(tab);
                if (view == webView) {
                    webProgress.setVisibility(View.GONE);
                    currentUrl = tab.url;
                    baseUrl = tab.baseUrl;
                    pageTitle = tab.title;
                    pageBytes = tab.bytes;
                    charset = tab.charset;
                    urlInput.setText(tab.url);
                    setStatus(tab.status);
                    injectBridge();
                    if (adBlock) scheduleAdApply();
                    if ("edit".equals(panel)) refreshRulePreviews();
                }
                if (view != webView) freezeWebView(tab, true);
            }
            @Override public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                WebTab tab = tabFor(view);
                if (tab != null) updateTabUrl(tab, url);
            }
            @Override public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                WebTab tab = tabFor(view);
                if (tab != null) {
                    tab.loading = false;
                    tab.status = "加载失败";
                }
                if (view == webView) {
                    webProgress.setVisibility(View.GONE);
                    setStatus("加载失败");
                    toast("加载失败：" + description);
                }
            }
        };
        tabChrome = new WebChromeClient() {
            @Override public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, android.os.Message resultMsg) {
                return false;
            }
            @Override public void onProgressChanged(WebView view, int newProgress) {
                if (newProgress >= 100 && view == webView) {
                    webProgress.setVisibility(View.GONE);
                    String u = view.getUrl();
                    if (u != null && !u.isEmpty()) {
                        WebTab tab = tabFor(view);
                        if (tab != null) updateTabUrl(tab, u);
                    }
                    if (!bridgeInjected) injectBridge();
                }
            }
        };
        configureWebView(webView);
    }
    private boolean handleWebNavigation(WebView view, String url) {
        WebTab tab = tabFor(view);
        if (tab == null) return true;
        if (picking && view == webView) return true;
        if (!interact || !allowJump) {
            if (view == webView) toast("交互模式或网页跳转已关闭");
            return true;
        }
        if (url == null) return true;
        if (!url.matches("(?i)^https?://.*")) return false;
        if (view != webView) return false;
        if (tab.loading) return false;
        loadUrl(url, true);
        return true;
    }
    private void configureWebView(WebView v) {
        WebSettings ws = v.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);
        ws.setLoadWithOverviewMode(true);
        ws.setUseWideViewPort(true);
        ws.setSupportZoom(true);
        ws.setBuiltInZoomControls(false);
        ws.setDisplayZoomControls(false);
        ws.setJavaScriptCanOpenWindowsAutomatically(false);
        ws.setSupportMultipleWindows(false);
        ws.setMediaPlaybackRequiresUserGesture(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        ws.setUserAgentString(DEFAULT_UA);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(v, true);
        v.addJavascriptInterface(new JsBridge(), "ShiYuan");
        v.setBackgroundColor(0xFFFFFFFF);
        v.setWebViewClient(tabClient);
        v.setWebChromeClient(tabChrome);
    }
    private WebTab activeTab() {
        if (tabIndex < 0 || tabIndex >= tabs.size()) return null;
        return tabs.get(tabIndex);
    }
    private WebTab tabFor(WebView view) {
        for (WebTab t : tabs) if (t.view == view) return t;
        return null;
    }
    private void updateTabUrl(WebTab tab, String url) {
        if (tab == null || url == null) return;
        String u = url.trim();
        if (u.isEmpty() || u.startsWith("about:")) return;
        tab.url = u;
        tab.baseUrl = u;
        if (tab == activeTab()) {
            currentUrl = u;
            baseUrl = u;
            if (!u.equals(String.valueOf(urlInput.getText()))) urlInput.setText(u);
            if (bridgeInjected) syncBridge();
        }
    }
    private String tabStatus(WebTab tab) {
        String st = ("live".equals(previewMode) || "render".equals(fetchMode)) ? ("render".equals(fetchMode) ? "渲染" : "直出") : ("snap".equals(previewMode) ? "快照" : "原样");
        if (tab.bytes > 0 && !"live".equals(previewMode) && !"render".equals(fetchMode)) st += " · " + (tab.bytes / 1024) + " KB · " + tab.charset;
        if (tab.title != null && !tab.title.isEmpty()) st += " · " + tab.title;
        return st;
    }
    private void activateTab(WebTab tab, boolean prepareBridge) {
        if (tab == null) return;
        for (WebTab t : tabs) t.view.setVisibility(t == tab ? View.VISIBLE : View.GONE);
        int idx = tabs.indexOf(tab);
        if (idx >= 0) tabIndex = idx;
        webView = tab.view;
        currentUrl = tab.url;
        baseUrl = tab.baseUrl;
        pageTitle = tab.title;
        pageBytes = tab.bytes;
        charset = tab.charset;
        if (!tab.url.isEmpty()) urlInput.setText(tab.url);
        webPlaceholder.setVisibility(tab.url.isEmpty() ? View.VISIBLE : View.GONE);
        webProgress.setVisibility(tab.loading ? View.VISIBLE : View.GONE);
        if (tab.status != null && !tab.status.isEmpty()) setStatus(tab.status);
        resetBridgeState();
        if (prepareBridge && !tab.loading) injectBridge();
        if (adBlock) scheduleAdApply();
        syncWebFreezeState();
    }
    private WebTab createTabAfterCurrent() {
        while (tabs.size() > tabIndex + 1) {
            WebTab gone = tabs.remove(tabs.size() - 1);
            destroyTab(gone);
        }
        while (tabs.size() >= MAX_TABS && tabIndex > 0) {
            WebTab gone = tabs.remove(0);
            tabIndex--;
            destroyTab(gone);
        }
        WebTab tab = new WebTab();
        tab.view = new WebView(this);
        configureWebView(tab.view);
        tab.view.setVisibility(View.GONE);
        webContainer.addView(tab.view, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        tabs.add(tabIndex < 0 ? 0 : tabIndex + 1, tab);
        if (tabIndex < 0) tabIndex = 0; else tabIndex++;
        return tab;
    }
    private void destroyTab(WebTab tab) {
        if (tab == null) return;
        try {
            tab.view.stopLoading();
            webContainer.removeView(tab.view);
            tab.view.destroy();
        } catch (Exception ignored) {}
    }

    private static final String PAUSE_MEDIA_JS =
            "(function(){function p(d){try{var m=d.querySelectorAll('video,audio');for(var i=0;i<m.length;i++){try{m[i].pause();}catch(e){}}"
            + "var f=d.querySelectorAll('iframe');for(var j=0;j<f.length;j++){try{if(f[j].contentDocument)p(f[j].contentDocument);}catch(e){}}}catch(e){}}p(document);})()";

    private void freezeWebView(WebTab tab, boolean freeze) {
        if (tab == null || tab.view == null) return;
        try {
            if (freeze) {
                boolean was = tab.frozen;
                tab.frozen = true;
                if (!was) tab.view.onPause();
                try { tab.view.evaluateJavascript(PAUSE_MEDIA_JS, null); } catch (Exception ignored) {}
            } else {
                if (!tab.frozen) return;
                tab.frozen = false;
                tab.view.onResume();
            }
        } catch (Exception ignored) {}
    }

    /** 只有当前正在浏览且在前台的网页保持活跃；其余标签暂停渲染/动画并暂停音视频。 */
    private void syncWebFreezeState() {
        if (tabs.isEmpty()) return;
        boolean browsing = activityResumed && ("web".equals(panel) || ("inspector".equals(panel) && !inspectorFull));
        WebTab active = activeTab();
        for (WebTab t : tabs) {
            boolean freeze = !browsing || t != active;
            freezeWebView(t, freeze);
        }
    }

    private void setupNav() {
        nav.removeAllViews();
        navPrev = addNavItem(R.drawable.ic_nav_prev, "", 0.6f, () -> goPreviousPage(true));
        navSettings = addNavItem(R.drawable.ic_nav_settings, "设置", 1f, () -> { if ("settings".equals(panel)) showWeb(); else showSettings(); });
        navEdit = addNavItem(R.drawable.ic_nav_edit, "编辑", 1f, () -> { if ("edit".equals(panel)) showWeb(); else openEditFromNav(); });
        navDebug = addNavItem(R.drawable.ic_nav_debug, "调试", 1f, () -> {
            if ("debug".equals(panel)) showWeb();
            else showDebug();
        });
        navNext = addNavItem(R.drawable.ic_nav_next, "", 0.6f, () -> navGo(1));
    }

    private TextView addNavItem(int iconRes, String label, float weight, Runnable action) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, weight));
        ImageView iconView = new ImageView(this);
        iconView.setImageResource(iconRes);
        iconView.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        iconView.setColorFilter(color(R.color.sub));
        iconView.setLayoutParams(new LinearLayout.LayoutParams(dp(22), dp(22)));
        TextView hintView = new TextView(this);
        hintView.setText(label.isEmpty() ? "" : "再点返回");
        hintView.setTextSize(8); hintView.setGravity(Gravity.CENTER);
        hintView.setIncludeFontPadding(false);
        hintView.setTextColor(color(R.color.label));
        hintView.setVisibility(View.GONE);
        TextView labelView = new TextView(this);
        labelView.setText(label); labelView.setTextSize(11); labelView.setGravity(Gravity.CENTER);
        labelView.setTextColor(color(R.color.sub));
        box.addView(hintView); box.addView(iconView); box.addView(labelView);
        box.setOnClickListener(v -> action.run());
        NavItem item = new NavItem();
        item.icon = iconView;
        item.label = labelView;
        item.hint = hintView;
        box.setTag(item);
        nav.addView(box);
        return labelView;
    }

    private void setNavSelected(View selectedBox) {
        boolean workspace = "edit".equals(panel) || "settings".equals(panel) || "debug".equals(panel);
        for (int i = 0; i < nav.getChildCount(); i++) {
            View child = nav.getChildAt(i);
            Object tag = child.getTag();
            if (tag instanceof NavItem) {
                NavItem item = (NavItem) tag;
                boolean on = child == selectedBox;
                int c = color(on ? R.color.label : R.color.sub);
                item.icon.setColorFilter(c);
                item.label.setTextColor(c);
                item.hint.setTextColor(color(R.color.label));
                item.hint.setVisibility(on && workspace ? View.VISIBLE : View.GONE);
            }
        }
    }
    private View navBox(TextView label) { return label == null ? null : (View) label.getParent(); }

    /** 返回上一页：优先网页历史后退，其次上一个网页标签。 */
    private void goPreviousPage(boolean announce) {
        if (picking) { cancelPick(); return; }
        if (webView != null && webView.canGoBack() && ("web".equals(panel) || "inspector".equals(panel))) {
            webView.goBack();
            return;
        }
        if (tabIndex > 0) { navGo(-1); return; }
        if (announce) toast("没有上一页了");
    }

    private void navGo(int d) {
        int t = tabIndex + d;
        if (t < 0 || t >= tabs.size()) { toast(d < 0 ? "没有上一个网页了" : "没有下一个网页了"); return; }
        clearPick();
        activateTab(tabs.get(t), true);
        showWeb();
    }

    /** 控制主区域：只网页、只面板、或点选审核时的 5:5 分屏。 */
    private void setSplitView(boolean showWeb, boolean showPanel) {
        webContainer.setVisibility(showWeb ? View.VISIBLE : View.GONE);
        panelContainer.setVisibility(showPanel ? View.VISIBLE : View.GONE);
        boolean both = showWeb && showPanel;
        splitDivider.setVisibility(both ? View.VISIBLE : View.GONE);
        if (both) {
            setWeight(webContainer, splitRatio);
            setWeight(panelContainer, 1f - splitRatio);
        } else if (showWeb) {
            setWeight(webContainer, 1f);
            setWeight(panelContainer, 0f);
        } else if (showPanel) {
            setWeight(webContainer, 0f);
            setWeight(panelContainer, 1f);
        }
        syncWebFreezeState();
    }

    private void setWeight(View v, float w) {
        ViewGroup.LayoutParams raw = v.getLayoutParams();
        if (raw instanceof LinearLayout.LayoutParams) {
            LinearLayout.LayoutParams lp = (LinearLayout.LayoutParams) raw;
            lp.height = 0;
            lp.weight = w;
            v.setLayoutParams(lp);
        }
    }

    private void setSplitRatio(float r) {
        splitRatio = Math.max(0.15f, Math.min(0.85f, r));
        if (webContainer.getVisibility() == View.VISIBLE && panelContainer.getVisibility() == View.VISIBLE) {
            setWeight(webContainer, splitRatio);
            setWeight(panelContainer, 1f - splitRatio);
        }
    }

    private void applyInspectorSplit() {
        if (inspectorFull) setSplitView(false, true);
        else setSplitView(true, true);
    }

    private void setupDivider() {
        splitDivider.setClickable(true);
        splitDivider.setOnTouchListener(new View.OnTouchListener() {
            float startRawY;
            float startRatio;
            boolean moved;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        startRawY = e.getRawY();
                        startRatio = splitRatio;
                        moved = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dy = e.getRawY() - startRawY;
                        if (Math.abs(dy) > dp(2)) moved = true;
                        int available = split.getHeight() - splitDivider.getHeight();
                        if (available > 0) setSplitRatio(startRatio + dy / (float) available);
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        if (!moved) setSplitRatio(0.5f);
                        prefs.edit().putFloat("splitRatio", splitRatio).apply();
                        return true;
                }
                return false;
            }
        });
    }

    /** 全屏浏览网页。正在拾取时保留顶部提示条，等待点击元素。 */
    private void showWeb() {
        rememberEditScroll();
        panel = "web";
        setSplitView(true, false);
        setNavSelected(null);
        banner.setVisibility(picking ? View.VISIBLE : View.GONE);
        WebTab tab = activeTab();
        boolean empty = tab == null || tab.url.isEmpty();
        webPlaceholder.setVisibility(empty ? View.VISIBLE : View.GONE);
        webProgress.setVisibility(tab != null && tab.loading ? View.VISIBLE : View.GONE);
    }

    /** 关闭审核页但保留当前拾取状态，回到全屏网页继续点元素。 */
    private void closeInspector() {
        if (!"inspector".equals(panel)) return;
        if (isAdPick()) clearAdPreviewInWebView();
        inspectorFull = false;
        pickInfo = null;
        treeExpanded.clear();
        try {
            webView.evaluateJavascript("var a=document.querySelectorAll('.rp-ins-hl');for(var i=0;i<a.length;i++){a[i].classList.remove('rp-ins-hl');}", null);
        } catch (Exception ignored) {}
        showWeb();
    }

    private void showHome() {
        rememberEditScroll();
        panel = "home";
        clearPick();
        setSplitView(false, true);
        panelContainer.removeAllViews();
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(dp(20), dp(16), dp(20), dp(16));
        TextView title = new TextView(this);
        title.setText("拾源"); title.setTextSize(24); title.setTextColor(color(R.color.white)); title.setGravity(Gravity.CENTER);
        box.addView(title);
        TextView sub = new TextView(this);
        sub.setText("在网页上点选元素，生成阅读书源 / 订阅源"); sub.setTextSize(12); sub.setTextColor(color(R.color.sub)); sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, dp(6), 0, dp(12));
        box.addView(sub);
        Button b1 = makeBigButton("订阅源", true, v -> startEdit("rss"));
        Button b2 = makeBigButton("书源", false, v -> startEdit("book"));
        Button b3 = makeBigButton("导入源", false, v -> importDialog());
        box.addView(b1); box.addView(b2); box.addView(b3);
        TextView hint = new TextView(this);
        hint.setText("先在上方输入网址，再选择类型"); hint.setTextSize(11); hint.setTextColor(color(R.color.sub)); hint.setGravity(Gravity.CENTER);
        hint.setPadding(0, dp(10), 0, 0);
        box.addView(hint);
        panelContainer.addView(box);
        setNavSelected(null);
        WebTab tab = activeTab();
        webPlaceholder.setVisibility((tab == null || tab.url.isEmpty()) ? View.VISIBLE : View.GONE);
        banner.setVisibility(View.GONE);
    }

    private Button makeBigButton(String text, boolean primary, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(text); b.setTextSize(14); b.setTextColor(color(R.color.white)); b.setAllCaps(false);
        b.setBackgroundResource(primary ? R.drawable.bg_panel_button_primary : R.drawable.bg_panel_button);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(46));
        lp.topMargin = dp(6);
        b.setLayoutParams(lp);
        b.setOnClickListener(l);
        return b;
    }

    private String normalizeUrl(String raw) {
        String u = raw == null ? "" : raw.trim();
        if (u.isEmpty()) return "";
        if (!u.matches("(?i)^https?://.*")) u = "http://" + u;
        return u;
    }
    private String hostOf(String u) {
        try { return new URL(u).getHost(); } catch (Exception e) { return u.replaceAll("(?i)^https?://", "").split("/")[0]; }
    }
    private String originOf(String u) {
        try { URL x = new URL(u); return x.getProtocol() + "://" + x.getHost() + (x.getPort() > 0 ? ":" + x.getPort() : "") + "/"; }
        catch (Exception e) { return u; }
    }
    private String guessName(String host) {
        String h = host == null ? "" : host.toLowerCase();
        h = h.replaceFirst("^www\\.", "");
        return h.isEmpty() ? "拾源" : h;
    }

    private void startEdit(String m) {
        String u = normalizeUrl(urlInput.getText().toString());
        if (u.isEmpty()) { toast("请先填写网址"); return; }
        mode = m;
        group = "basic";
        String h = hostOf(u);
        String stored = "rss".equals(m) ? rssRules.get("sourceUrl") : bookRules.get("bookSourceUrl");
        String prev = (stored == null || stored.isEmpty()) ? null : hostOf(stored);
        if (prev == null || !prev.equals(h) || rules().isEmpty()) {
            rules().clear();
            if ("rss".equals(m)) {
                rssRules.put("sourceName", guessName(h));
                rssRules.put("sourceUrl", u);
            } else {
                bookRules.put("bookSourceName", guessName(h));
                bookRules.put("bookSourceUrl", originOf(u));
            }
        } else {
            if ("rss".equals(m)) rssRules.put("sourceUrl", u);
            else bookRules.put("bookSourceUrl", originOf(u));
        }
        urlInput.setText(u);
        loadUrl(u, true);
        editScrollY = 0;
        showEdit();
        saveState();
    }

    private void openEditFromNav() {
        if (currentUrl.isEmpty()) { toast("请先填写网址"); return; }
        if (rules().isEmpty()) { startEdit(mode); return; }
        showEdit();
    }

    private Field[] fieldsFor(String m, String g) {
        if ("rss".equals(m)) {
            switch (g) {
                case "list": return RSS_LIST;
                case "webview": return RSS_WEBVIEW;
                case "advanced": return RSS_ADVANCED;
                default: return RSS_BASIC;
            }
        }
        switch (g) {
            case "search": return BOOK_SEARCH;
            case "explore": return BOOK_EXPLORE;
            case "info": return BOOK_INFO;
            case "toc": return BOOK_TOC;
            case "content": return BOOK_CONTENT;
            default: return BOOK_BASIC;
        }
    }
    private String[] tabsFor(String m) { return "rss".equals(m) ? RSS_TABS : BOOK_TABS; }
    private String[] tabNamesFor(String m) { return "rss".equals(m) ? RSS_TAB_NAMES : BOOK_TAB_NAMES; }

    private void showEdit() {
        if ("edit".equals(panel) && fieldsScroll != null) editScrollY = fieldsScroll.getScrollY();
        final int restoreY = editScrollY;
        panel = "edit";
        rulePreviewViews.clear();
        rulePreviewFields.clear();
        rulePreviewGen++;
        editFieldRows.clear();
        editFieldsBox = null;
        fieldsScroll = null;
        kitHeaderStatusView = null;
        clearPick();
        setSplitView(false, true);
        setNavSelected(navBox(navEdit));
        panelContainer.removeAllViews();
        LinearLayout rootBox = new LinearLayout(this);
        rootBox.setOrientation(LinearLayout.VERTICAL);
        rootBox.setLayoutParams(new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        editRoot = rootBox;

        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setBackgroundColor(color(R.color.title));
        head.setPadding(dp(10), 0, dp(8), 0);
        head.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42)));
        TextView title = new TextView(this);
        title.setText("rss".equals(mode) ? "编辑订阅源" : "编辑书源");
        title.setTextSize(15); title.setTextColor(color(R.color.white));
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        TextView backWeb = headButton("‹ 网页");
        backWeb.setOnClickListener(v -> showWeb());
        head.addView(backWeb);
        head.addView(title);
        TextView sw = headButton("⇄");
        sw.setOnClickListener(v -> {
            mode = "book".equals(mode) ? "rss" : "book";
            group = "basic";
            String cur = currentUrl.isEmpty() ? urlInput.getText().toString() : currentUrl;
            if (!cur.isEmpty()) {
                String h = hostOf(cur);
                if ("rss".equals(mode) && rssRules.isEmpty()) {
                    rssRules.put("sourceName", guessName(h));
                    rssRules.put("sourceUrl", normalizeUrl(cur));
                }
                if ("book".equals(mode) && bookRules.isEmpty()) {
                    bookRules.put("bookSourceName", guessName(h));
                    bookRules.put("bookSourceUrl", originOf(cur));
                }
            }
            showEdit();
        });
        head.addView(sw);
        TextView home = headButton("⌂");
        home.setOnClickListener(v -> showHome());
        head.addView(home);
        rootBox.addView(head);

        LinearLayout checks = new LinearLayout(this);
        checks.setOrientation(LinearLayout.HORIZONTAL);
        checks.setGravity(Gravity.CENTER_VERTICAL);
        checks.setPadding(dp(12), dp(4), dp(12), dp(4));
        CheckBox cEnabled = makeCheck("启用", enabled, v -> { enabled = v; saveSettings(); });
        checks.addView(cEnabled);
        if ("rss".equals(mode)) {
            CheckBox cSingle = makeCheck("单 URL", singleUrl, v -> { singleUrl = v; saveSettings(); });
            checks.addView(cSingle);
        }
        CheckBox cCookie = makeCheck("Cookie.Jar", cookieJar, v -> { cookieJar = v; saveSettings(); });
        checks.addView(cCookie);
        View checkSpacer = new View(this);
        checkSpacer.setLayoutParams(new LinearLayout.LayoutParams(0, 1, 1));
        checks.addView(checkSpacer);
        checks.addView(editCleanButton("清理本页", () -> confirmCleanEdit(false)));
        checks.addView(editCleanButton("清理全部", () -> confirmCleanEdit(true)));
        rootBox.addView(checks);

        final String[] tabs = tabsFor(mode);
        final String[] names = tabNamesFor(mode);
        LinearLayout tabRow = new LinearLayout(this);
        tabRow.setOrientation(LinearLayout.HORIZONTAL);
        tabRow.setBackgroundColor(0xFF1F1F1F);
        for (int i = 0; i < tabs.length; i++) {
            final String tg = tabs[i];
            TextView tv = new TextView(this);
            tv.setText(names[i]); tv.setTextSize(12); tv.setGravity(Gravity.CENTER);
            tv.setPadding(dp(4), dp(9), dp(4), dp(9));
            tv.setTextColor(tg.equals(group) ? color(R.color.white) : color(R.color.sub));
            tv.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            tv.setOnClickListener(v -> { group = tg; showEdit(); });
            tabRow.addView(tv);
        }
        rootBox.addView(tabRow);

        ScrollView scroll = new ScrollView(this);
        fieldsScroll = scroll;
        scroll.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        LinearLayout fieldsBox = new LinearLayout(this);
        fieldsBox.setOrientation(LinearLayout.VERTICAL);
        fieldsBox.setPadding(dp(12), dp(4), dp(12), dp(8));
        editFieldsBox = fieldsBox;
        Field[] fields = fieldsFor(mode, group);
        for (Field f : fields) fieldsBox.addView(makeFieldRow(f));
        if ("rss".equals(mode) && "webview".equals(group)) fieldsBox.addView(buildKitBox());
        scroll.addView(fieldsBox);
        rootBox.addView(scroll);

        LinearLayout foot = new LinearLayout(this);
        foot.setOrientation(LinearLayout.HORIZONTAL);
        foot.setBackgroundColor(color(R.color.footer));
        foot.setPadding(dp(8), dp(7), dp(8), dp(7));
        Button bJson = smallButton("预览 JSON");
        bJson.setOnClickListener(v -> showJsonDialog());
        Button bReader = smallButton("阅读模式");
        bReader.setOnClickListener(v -> showReaderPreview());
        Button bExport = smallButton("导出");
        bExport.setOnClickListener(v -> exportJson());
        foot.addView(bJson); foot.addView(bReader); foot.addView(bExport);
        rootBox.addView(foot);

        panelContainer.addView(rootBox);
        syncBridge();
        refreshRulePreviews();
        if (scrollKit) {
            scrollKit = false;
            if (restoreY > 0) scroll.post(() -> { if (fieldsScroll == scroll) scroll.scrollTo(0, restoreY); });
            else scroll.post(() -> scroll.fullScroll(View.FOCUS_DOWN));
        } else if (restoreY > 0) {
            scroll.post(() -> { if (fieldsScroll == scroll) scroll.scrollTo(0, restoreY); });
        }
    }

    private TextView editCleanButton(String text, Runnable r) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(9);
        t.setTextColor(color(R.color.white));
        t.setGravity(Gravity.CENTER);
        t.setPadding(dp(5), dp(5), dp(5), dp(5));
        t.setBackgroundResource(R.drawable.bg_panel_button);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.leftMargin = dp(3);
        t.setLayoutParams(lp);
        t.setOnClickListener(v -> r.run());
        return t;
    }

    private String editTabName(String g) {
        String[] tabs = tabsFor(mode), names = tabNamesFor(mode);
        for (int i = 0; i < tabs.length; i++) if (tabs[i].equals(g)) return names[i];
        return g;
    }

    private List<String> editCleanKeys(String g) {
        List<String> keys = new ArrayList<>();
        if ("basic".equals(g)) return keys;
        for (Field f : fieldsFor(mode, g)) {
            if (f != null && f.key != null && !f.key.isEmpty() && !keys.contains(f.key)) keys.add(f.key);
        }
        return keys;
    }

    private List<String> allEditCleanKeys() {
        List<String> keys = new ArrayList<>();
        String[] groups = tabsFor(mode);
        for (String g : groups) {
            if ("basic".equals(g)) continue;
            for (String k : editCleanKeys(g)) if (!keys.contains(k)) keys.add(k);
        }
        for (String k : new ArrayList<>(rules().keySet())) {
            if (k != null && k.startsWith("rule") && !keys.contains(k)) keys.add(k);
        }
        return keys;
    }

    private void confirmCleanEdit(final boolean all) {
        if (!"edit".equals(panel)) return;
        final List<String> keys = all ? allEditCleanKeys() : editCleanKeys(group);
        final boolean clearKit = all ? "rss".equals(mode) : ("rss".equals(mode) && "webview".equals(group));
        if (keys.isEmpty() && !clearKit) {
            toast(all ? "没有可清理的规则" : "本页没有可清理的规则");
            return;
        }
        int filled = 0;
        for (String k : keys) {
            String v = rules().get(k);
            if (v != null && !v.trim().isEmpty()) filled++;
        }
        StringBuilder msg = new StringBuilder();
        if (all) {
            msg.append("将清空当前").append("book".equals(mode) ? "书源" : "订阅源")
                    .append("所有页的规则（共 ").append(keys.size()).append(" 项，已填写 ").append(filled).append(" 项）。");
        } else {
            msg.append("将清空「").append(editTabName(group)).append("」页的规则（共 ")
                    .append(keys.size()).append(" 项，已填写 ").append(filled).append(" 项）。");
        }
        if (clearKit) msg.append("\n同时清空内容套件的选择器、属性、附加选择器和固定视频地址。");
        msg.append("\n源名称、源 URL、请求头等基础信息保留。\n此操作不可撤销。");
        new AlertDialog.Builder(this)
                .setTitle(all ? "清理全部规则？" : "清理本页规则？")
                .setMessage(msg.toString())
                .setPositiveButton("清理", (d, w) -> {
                    for (String k : keys) rules().remove(k);
                    if (clearKit) kit = defaultKit();
                    saveState();
                    showEdit();
                    toast(all ? "已清理全部规则" : "已清理本页规则");
                })
                .setNegativeButton("取消", null)
                .show();
    }

    private TextView headButton(String text) {
        TextView t = new TextView(this);
        t.setText(text); t.setTextSize(15); t.setTextColor(color(R.color.white));
        t.setPadding(dp(7), dp(5), dp(7), dp(5));
        t.setBackgroundResource(R.drawable.bg_panel_button);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.leftMargin = dp(6);
        t.setLayoutParams(lp);
        return t;
    }

    private CheckBox makeCheck(String text, boolean checked, BoolCb l) {
        CheckBox c = new CheckBox(this);
        c.setText(text); c.setTextSize(12); c.setTextColor(color(R.color.txt));
        c.setChecked(checked);
        c.setPadding(0, dp(4), dp(12), dp(4));
        c.setOnCheckedChangeListener((b, v) -> l.on(v));
        return c;
    }

    private View makeFieldRow(Field f) {
        LinearLayout wrap = new LinearLayout(this);
        wrap.setOrientation(LinearLayout.VERTICAL);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(2), dp(7), dp(2), dp(8));
        LinearLayout left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);
        left.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        SpannableStringBuilder label = new SpannableStringBuilder(f.label + " (" + f.key + ")");
        int start = f.label.length() + 2;
        label.setSpan(new ForegroundColorSpan(0xFFB0764A), start, label.length(), 0);
        TextView tvLabel = new TextView(this);
        tvLabel.setText(label); tvLabel.setTextSize(13); tvLabel.setTextColor(color(R.color.label));
        left.addView(tvLabel);
        String v = rules().get(f.key);
        TextView tvVal = new TextView(this);
        tvVal.setTextSize(12);
        tvVal.setTypeface(Typeface.MONOSPACE);
        tvVal.setLineSpacing(0, 1.25f);
        if (v == null || v.isEmpty()) {
            tvVal.setText(isValueKind(f.kind) ? "（点此编辑）" : "（点此选择功能 → 回网页点元素）");
            tvVal.setTextColor(0xFF6D6D6D);
            tvVal.setTypeface(Typeface.DEFAULT);
        } else {
            String show = v;
            if ("ruleContent".equals(f.key) && v.length() > 400) show = v.substring(0, 400) + "…";
            tvVal.setText(show);
            tvVal.setTextColor(color(R.color.txt));
        }
        left.addView(tvVal);
        if (hasRulePreview(f, v)) {
            TextView pv = new TextView(this);
            pv.setText("抓取: 读取中…");
            pv.setTextSize(10);
            pv.setTextColor(color(R.color.sub));
            pv.setSingleLine(true);
            pv.setEllipsize(TextUtils.TruncateAt.END);
            pv.setPadding(0, dp(2), 0, 0);
            left.addView(pv);
            rulePreviewViews.put(f.key, pv);
            rulePreviewFields.add(f);
        }
        row.addView(left);
        if (isPickKind(f.kind, f.key)) {
            TextView auto = new TextView(this);
            auto.setText("自动");
            auto.setTextSize(11);
            auto.setTextColor(color(R.color.label));
            auto.setPadding(dp(6), dp(8), dp(6), dp(8));
            auto.setOnClickListener(vw -> autoPickField(f));
            row.addView(auto);
        }
        if ("header".equals(f.kind)) {
            TextView extract = new TextView(this);
            extract.setText("提取");
            extract.setTextSize(11);
            extract.setTextColor(color(R.color.label));
            extract.setPadding(dp(6), dp(8), dp(6), dp(8));
            extract.setOnClickListener(vw -> extractPageHeaders(f));
            row.addView(extract);
        }
        TextView edit = new TextView(this);
        edit.setText("✎"); edit.setTextSize(14); edit.setTextColor(color(R.color.accent));
        edit.setPadding(dp(8), dp(8), dp(8), dp(8));
        edit.setOnClickListener(vw -> editFieldDialog(f));
        row.addView(edit);
        row.setOnClickListener(vw -> {
            if (isPickKind(f.kind, f.key)) beginPick(f.key, f.kind, f.label);
            else editFieldDialog(f);
        });
        wrap.addView(row);
        View line = new View(this);
        line.setBackgroundColor(color(R.color.line));
        line.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1));
        wrap.addView(line);
        editFieldRows.put(f.key, wrap);
        return wrap;
    }

    private int rememberEditScroll() {
        if ("edit".equals(panel) && fieldsScroll != null) editScrollY = fieldsScroll.getScrollY();
        return editScrollY;
    }

    private Field editFieldByKey(String key) {
        if (key == null) return null;
        for (Field f : fieldsFor(mode, group)) {
            if (key.equals(f.key)) return f;
        }
        return null;
    }

    private void removeRulePreviewBinding(String key) {
        if (key == null) return;
        rulePreviewViews.remove(key);
        for (int i = rulePreviewFields.size() - 1; i >= 0; i--) {
            Field f = rulePreviewFields.get(i);
            if (f != null && key.equals(f.key)) rulePreviewFields.remove(i);
        }
    }

    /** 只替换一个字段行（值/预览/点击处理），不重建整个编辑页，保持字段列表滚动位置。 */
    private boolean refreshEditFieldRow(Field f) {
        if (f == null || editFieldsBox == null) return false;
        View old = editFieldRows.get(f.key);
        if (old == null || old.getParent() != editFieldsBox) return false;
        final int idx = editFieldsBox.indexOfChild(old);
        if (idx < 0) return false;
        final int y = fieldsScroll != null ? fieldsScroll.getScrollY() : editScrollY;
        editFieldsBox.removeView(old);
        removeRulePreviewBinding(f.key);
        View row = makeFieldRow(f);
        editFieldsBox.addView(row, idx);
        if (fieldsScroll != null && y > 0) {
            fieldsScroll.post(() -> { if (fieldsScroll != null) fieldsScroll.scrollTo(0, y); });
        }
        return true;
    }

    private void updateEditFieldRow(String key) {
        Field f = editFieldByKey(key);
        if (f == null) return;
        if (!refreshEditFieldRow(f)) {
            if ("edit".equals(panel)) showEdit();
            return;
        }
        if (f.key != null && f.key.startsWith("rule")) refreshRulePreviews();
    }

    /** 从点选审核页返回缓存的编辑页视图（可保持滚动位置与预览绑定），再增量更新对应字段行。 */
    private boolean returnToEditView() {
        if (editRoot == null || panelContainer == null) return false;
        if (editRoot.getParent() != panelContainer) {
            panelContainer.removeAllViews();
            panelContainer.addView(editRoot);
        }
        panel = "edit";
        setSplitView(false, true);
        setNavSelected(navBox(navEdit));
        banner.setVisibility(View.GONE);
        syncBridge();
        final int restoreY = editScrollY;
        if (fieldsScroll != null) {
            fieldsScroll.post(() -> { if (fieldsScroll != null) fieldsScroll.scrollTo(0, restoreY); });
        }
        return true;
    }

    private void refreshKitHeaderStatus() {
        if (kitHeaderStatusView == null) return;
        String raw = rules().get("header");
        boolean set = raw != null && !raw.trim().isEmpty();
        kitHeaderStatusView.setText(set ? "已设置（可重新提取）" : "未设置");
        kitHeaderStatusView.setTextColor(set ? color(R.color.txt) : 0xFF6D6D6D);
    }

    private boolean hasRulePreview(Field f, String rule) {
        return f != null && rule != null && !rule.trim().isEmpty()
                && f.key != null && f.key.startsWith("rule");
    }

    private void refreshRulePreviews() {
        final int gen = ++rulePreviewGen;
        if (rulePreviewViews.isEmpty() || rulePreviewFields.isEmpty()) return;
        if (currentUrl == null || currentUrl.trim().isEmpty()) {
            for (TextView tv : rulePreviewViews.values()) tv.setText("抓取: 请先打开网页");
            return;
        }
        JSONArray entries = new JSONArray();
        for (Field f : rulePreviewFields) {
            String rule = rules().get(f.key);
            if (rule == null || rule.trim().isEmpty()) continue;
            try {
                JSONObject o = new JSONObject();
                o.put("key", f.key);
                o.put("kind", f.kind);
                o.put("rule", rule);
                entries.put(o);
            } catch (Exception ignored) {}
        }
        if (entries.length() == 0) return;
        evalJsModule("pick", "window.__SY && window.__SY.previewRules ? window.__SY.previewRules("
                + JSONObject.quote(entries.toString()) + ") : '{}'", value -> {
            if (gen != rulePreviewGen || !"edit".equals(panel)) return;
            boolean any = false;
            try {
                JSONObject o = new JSONObject(value);
                JSONArray results = o.optJSONArray("results");
                if (results != null) {
                    for (int i = 0; i < results.length(); i++) {
                        JSONObject r = results.optJSONObject(i);
                        if (r == null) continue;
                        TextView tv = rulePreviewViews.get(r.optString("key", ""));
                        if (tv == null) continue;
                        String summary = r.optString("summary", "");
                        tv.setText(summary.isEmpty() ? "抓取: 未命中" : summary);
                        any = true;
                    }
                }
            } catch (Exception ignored) {}
            if (!any) {
                for (TextView tv : rulePreviewViews.values()) tv.setText("抓取: 读取失败");
            }
        });
    }

    private boolean isValueKind(String kind) {
        return "name".equals(kind) || "url".equals(kind) || "text".equals(kind) || "header".equals(kind)
            || "js".equals(kind) || "searchUrl".equals(kind) || "bool".equals(kind);
    }
    private boolean isPickKind(String kind, String key) {
        if ("ruleContent".equals(key) && "rss".equals(mode)) return false;
        return "list".equals(kind) || "title".equals(kind) || "link".equals(kind) || "image".equals(kind)
            || "date".equals(kind) || "desc".equals(kind) || "next".equals(kind) || "content".equals(kind)
            || "video".equals(kind) || "category".equals(kind) || "exploreUrl".equals(kind);
    }

    private void editFieldDialog(Field f) {
        final EditText et = new EditText(this);
        et.setText(rules().get(f.key) == null ? "" : rules().get(f.key));
        et.setTextColor(color(R.color.txt));
        et.setTextSize(12);
        et.setTypeface(Typeface.MONOSPACE);
        boolean multi = "header".equals(f.kind) || "js".equals(f.kind) || "content".equals(f.kind)
            || "list".equals(f.kind) || "title".equals(f.kind) || "link".equals(f.kind) || "image".equals(f.kind)
            || "date".equals(f.kind) || "desc".equals(f.kind) || "next".equals(f.kind) || "category".equals(f.kind)
            || "exploreUrl".equals(f.kind) || "searchUrl".equals(f.kind) || "text".equals(f.kind) && f.key.contains("Comment");
        et.setInputType(multi ? (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE) : InputType.TYPE_CLASS_TEXT);
        et.setMinLines(multi ? 4 : 1);
        et.setGravity(Gravity.TOP | Gravity.START);
        int pad = dp(12);
        et.setPadding(pad, pad, pad, pad);
        et.setBackgroundResource(R.drawable.bg_input);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(16), dp(8), dp(16), 0);
        box.addView(et, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, multi ? dp(180) : dp(52)));
        AlertDialog.Builder b = new AlertDialog.Builder(this)
            .setTitle(f.label + " (" + f.key + ")")
            .setView(box)
            .setPositiveButton("确定", (d, w) -> {
                rules().put(f.key, et.getText().toString());
                saveState();
                updateEditFieldRow(f.key);
            })
            .setNegativeButton("取消", null);
        if ("header".equals(f.kind)) {
            b.setNeutralButton("默认请求头", (d, w) -> {
                try {
                    JSONObject h = new JSONObject();
                    h.put("User-Agent", DEFAULT_UA);
                    rules().put(f.key, h.toString()); saveState(); updateEditFieldRow(f.key);
                    toast("已填入默认请求头");
                } catch (Exception ignored) {}
            });
        }
        b.show();
    }

    private Button smallButton(String text) {
        Button b = new Button(this);
        b.setText(text); b.setTextSize(12); b.setTextColor(color(R.color.white)); b.setAllCaps(false);
        b.setBackgroundResource("导出".equals(text) ? R.drawable.bg_panel_button_primary : R.drawable.bg_panel_button);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(36), 1);
        lp.leftMargin = dp(3); lp.rightMargin = dp(3);
        b.setLayoutParams(lp);
        return b;
    }

    private boolean kitHasType(String t) {
        JSONArray a = kit.optJSONArray("types");
        if (a == null) return false;
        for (int i = 0; i < a.length(); i++) if (t.equals(a.optString(i))) return true;
        return false;
    }
    private void kitToggleType(String t) {
        try {
            JSONArray old = kit.optJSONArray("types");
            List<String> list = new ArrayList<>();
            boolean has = false;
            if (old != null) for (int i = 0; i < old.length(); i++) {
                String v = old.optString(i);
                if (t.equals(v)) has = true; else list.add(v);
            }
            if (!has) list.add(t);
            JSONArray n = new JSONArray();
            for (String v : list) n.put(v);
            kit.put("types", n);
        } catch (Exception ignored) {}
    }
    private String kitSel(String sub) {
        JSONObject o = kit.optJSONObject("sel");
        return o == null ? "" : o.optString(sub, "");
    }
    private String kitAttr(String sub) {
        JSONObject o = kit.optJSONObject("attr");
        return o == null ? "" : o.optString(sub, "");
    }
    private JSONArray kitExtras() {
        JSONArray a = kit.optJSONArray("extra");
        if (a == null) { a = new JSONArray(); try { kit.put("extra", a); } catch (Exception ignored) {} }
        return a;
    }
    private JSONObject kitExtraAt(int idx) {
        JSONArray a = kitExtras();
        if (idx < 0 || idx >= a.length()) return null;
        return a.optJSONObject(idx);
    }
    private boolean kitExtraHas(String type) {
        JSONArray a = kitExtras();
        for (int i = 0; i < a.length(); i++) {
            JSONObject e = a.optJSONObject(i);
            if (e != null && type.equals(e.optString("type", "")) && !e.optString("sel", "").isEmpty()) return true;
        }
        return false;
    }
    private String kitTypeName(String type) {
        if ("text".equals(type)) return "文字";
        if ("image".equals(type)) return "图片";
        if ("video".equals(type)) return "视频";
        return type;
    }
    private boolean updateKitExtraSelection(int idx, String sel, String attr) {
        JSONObject e = kitExtraAt(idx);
        if (e == null) return false;
        try {
            e.put("sel", sel == null ? "" : sel);
            if (attr != null && !attr.isEmpty()) e.put("attr", attr); else e.remove("attr");
            return true;
        } catch (Exception ex) { return false; }
    }
    private void kitClear(String sub) {
        try {
            JSONObject o = kit.optJSONObject("sel"); if (o != null) o.remove(sub);
            JSONObject a = kit.optJSONObject("attr"); if (a != null) a.remove(sub);
        } catch (Exception ignored) {}
    }
    private boolean isKitRule() {
        String rc = rules().get("ruleContent");
        return rc != null && rc.contains("拾源·通用正文规则");
    }
    private String kitDescription() {
        StringBuilder sb = new StringBuilder();
        if (kitHasType("text")) sb.append("文字 ");
        if (kitHasType("video")) sb.append("视频 ");
        if (kitHasType("image")) sb.append("图片 ");
        if (sb.length() == 0) sb.append("未选类型 ");
        sb.append("· 选集 ").append(kit.optBoolean("episodes") ? "开" : "关");
        sb.append(" · 分页 ").append(kit.optInt("pages", 0) > 1 ? kit.optInt("pages") : "关");
        int ec = kitExtras().length();
        if (ec > 0) sb.append(" · 附加 ").append(ec).append(" 条");
        return sb.toString();
    }
    private void kitChanged(boolean regen) {
        saveState();
        String rc = rules().get("ruleContent");
        boolean auto = regen && (rc == null || rc.isEmpty() || rc.contains("拾源·通用正文规则"));
        if (auto) generateKitRule();
        else { scrollKit = true; showEdit(); }
    }
    private String evalKitJsSync(final String js, final long timeoutMs, final int gen) {
        final String[] out = new String[]{null};
        final CountDownLatch latch = new CountDownLatch(1);
        selfCheckLatch = latch;
        ui.post(() -> {
            if (gen >= 0 && gen != selfCheckGen) { latch.countDown(); return; }
            if (webView == null) { latch.countDown(); return; }
            try {
                evalJsModule("kit", js, value -> { out[0] = value; latch.countDown(); });
            } catch (Throwable t) {
                latch.countDown();
            }
        });
        try {
            if (!latch.await(Math.max(300L, timeoutMs), TimeUnit.MILLISECONDS)) return null;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        } finally {
            if (selfCheckLatch == latch) selfCheckLatch = null;
        }
        if (gen >= 0 && gen != selfCheckGen) return null;
        return out[0];
    }

    private JSONObject evalKitSelfCheck(final String html, final String base, final String cfg, final String pageSel, final String iframeJson, final int gen) {
        String js = "window.__SY && window.__SY.selfCheckPage ? window.__SY.selfCheckPage("
                + JSONObject.quote(html) + "," + JSONObject.quote(base) + ","
                + JSONObject.quote(cfg) + "," + JSONObject.quote(pageSel) + ","
                + JSONObject.quote(iframeJson == null ? "{}" : iframeJson) + ") : '{}'";
        String value = evalKitJsSync(js, SELF_CHECK_JS_TIMEOUT_MS, gen);
        if (value == null) return null;
        try { return new JSONObject(value); } catch (Exception e) { return null; }
    }

    private String currentHost() {
        String u = currentUrl == null ? "" : currentUrl;
        return hostOf(u).toLowerCase(Locale.US);
    }

    private boolean adSitePaused() {
        String h = currentHost();
        return !h.isEmpty() && adPausedHosts.contains(h);
    }

    private List<AdRuleStore.Rule> effectiveAdRules() {
        return adRules.effective(adBlock, adSitePaused(), currentHost());
    }

    private List<String> effectiveAdKeep() {
        List<String> out = new ArrayList<>();
        for (String s : adKeep) if (s != null && !s.trim().isEmpty() && !out.contains(s.trim())) out.add(s.trim());
        for (String k : new String[]{"text", "image", "video"}) {
            String s = kitSel(k);
            if (!s.isEmpty() && !out.contains(s)) out.add(s);
        }
        return out;
    }

    private void disableAdBlockInWebView() {
        if (webView == null) return;
        try { webView.evaluateJavascript(AdBlockManager.buildDisableJs(), null); } catch (Exception ignored) {}
    }

    private String adDocKey(WebTab tab) {
        if (tab == null) return "";
        return String.valueOf(tab.url) + "#" + tab.docSeq + "#" + adConfigVersion;
    }

    private void scheduleAdApply() { scheduleAdApply(180L); }

    private void scheduleAdApply(long delayMs) {
        if (webView == null) return;
        ui.removeCallbacks(adApplyTask);
        ui.postDelayed(adApplyTask, Math.max(120L, delayMs));
    }

    private void runScheduledAdApply() {
        if (webView == null || !adBlock) return;
        WebTab tab = activeTab();
        if (tab == null || tab.view != webView) return;
        if (adDocKey(tab).equals(tab.adAppliedKey)) return;
        applyAdBlockToWebView(false);
    }

    private String currentAdDiag() {
        String d = adLastDiag.get(currentHost());
        return d == null ? "" : d;
    }

    private void updateAdDiagView() {
        if (adDiagView == null) return;
        String d = currentAdDiag();
        adDiagView.setText("当前页诊断：" + (d.isEmpty() ? "尚未应用" : d));
    }

    private String adRuleRowLabel(AdRuleStore.Rule r) {
        StringBuilder sb = new StringBuilder(r.sel == null ? "" : r.sel);
        sb.append("\n").append("*".equals(r.scope) ? "全部网站" : "仅 " + r.scope);
        Integer hits = null;
        if (adHitsHost.equals(currentHost())) hits = adHits.get(r.id);
        if (hits != null) sb.append(" · 命中 ").append(hits);
        return sb.toString();
    }

    private void updateAdRuleHitViews() {
        if (adRuleViews.isEmpty()) return;
        Map<String, TextView> views = new HashMap<>(adRuleViews);
        Map<String, AdRuleStore.Rule> byId = new HashMap<>();
        for (AdRuleStore.Rule r : adRules.rules()) if (r != null) byId.put(r.id, r);
        for (Map.Entry<String, TextView> e : views.entrySet()) {
            AdRuleStore.Rule r = byId.get(e.getKey());
            TextView tv = e.getValue();
            if (r != null && tv != null) tv.setText(adRuleRowLabel(r));
        }
    }

    private void applyAdBlockToWebView(boolean toastResult) {
        if (webView == null || currentUrl == null || currentUrl.isEmpty()) return;
        final WebTab applyTab = activeTab();
        final String runHost = currentHost();
        final String applyKey = adDocKey(applyTab);
        final int gen = ++adApplyGen;
        if (!adBlock) {
            if (toastResult) { disableAdBlockInWebView(); toast("广告拦截已关闭"); }
            if (applyTab != null) applyTab.adAppliedKey = applyKey;
            return;
        }
        final List<AdRuleStore.Rule> activeRules = effectiveAdRules();
        if (activeRules.isEmpty()) {
            disableAdBlockInWebView();
            adHits.clear();
            adHitsHost = runHost;
            adLastDiag.put(runHost, runHost + " · " + (adSitePaused() ? "当前网站已暂停广告拦截" : "当前网站无生效规则"));
            ui.post(() -> { updateAdDiagView(); updateAdRuleHitViews(); });
            if (applyTab != null) applyTab.adAppliedKey = applyKey;
            if (toastResult) toast(adSitePaused() ? "当前网站已暂停广告拦截" : "没有设置广告清理规则");
            return;
        }
        final List<String> sels = new ArrayList<>();
        final List<String> ruleIds = new ArrayList<>();
        final List<Integer> ruleSelIdx = new ArrayList<>();
        for (AdRuleStore.Rule r : activeRules) {
            int idx = sels.indexOf(r.sel);
            if (idx < 0) { idx = sels.size(); sels.add(r.sel); }
            ruleIds.add(r.id);
            ruleSelIdx.add(idx);
        }
        final List<String> keep = effectiveAdKeep();
        final WebView target = webView;
        if (applyTab != null) applyTab.adAppliedKey = applyKey;
        try {
            target.evaluateJavascript(AdBlockManager.buildApplyJs(sels, keep), value -> {
                if (gen != adApplyGen || target != webView) return;
                String raw = decodeJsString(value);
                int total = 0;
                boolean css = false;
                JSONArray counts = null;
                try {
                    JSONObject o = new JSONObject(raw);
                    total = o.optInt("total", 0);
                    css = o.optBoolean("css", false);
                    counts = o.optJSONArray("counts");
                } catch (Exception ignored) {}
                Map<String, Integer> hits = new HashMap<>();
                if (counts != null) {
                    for (int i = 0; i < ruleIds.size(); i++) {
                        int idx = ruleSelIdx.get(i);
                        hits.put(ruleIds.get(i), counts.optInt(idx, 0));
                    }
                }
                adHits.clear();
                adHits.putAll(hits);
                adHitsHost = runHost;
                String diag = runHost + " · 规则 " + ruleIds.size() + " 条 · 命中 " + total + " 个 · "
                        + (css ? "CSS+JS" : "JS/白名单保护") + " · "
                        + android.text.format.DateFormat.format("HH:mm:ss", System.currentTimeMillis());
                adLastDiag.put(runHost, diag);
                ui.post(() -> { updateAdDiagView(); updateAdRuleHitViews(); });
                if (toastResult) toast("广告清理已应用：命中 " + total + " 个元素");
            });
        } catch (Exception e) {
            if (applyTab != null && gen == adApplyGen && applyKey.equals(applyTab.adAppliedKey)) applyTab.adAppliedKey = "";
        }
    }

    private String collectIframes(String html, String base) {
        final JSONObject map = new JSONObject();
        final List<String> urls = new ArrayList<>();
        try {
            java.util.regex.Matcher m = java.util.regex.Pattern.compile(
                    "<iframe[^>]+src=[\"']([^\"']+)[\"']", java.util.regex.Pattern.CASE_INSENSITIVE).matcher(html == null ? "" : html);
            while (m.find() && urls.size() < 3) {
                String raw = m.group(1);
                String u;
                try { u = new java.net.URL(new java.net.URL(base), raw).toString(); } catch (Exception e) { u = raw; }
                if (!u.matches("(?i)^https?://.*") || urls.contains(u)) continue;
                urls.add(u);
            }
        } catch (Exception ignored) {}
        if (urls.isEmpty()) return map.toString();
        java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newFixedThreadPool(urls.size());
        try {
            List<java.util.concurrent.Future<?>> futures = new ArrayList<>();
            for (final String u : urls) {
                futures.add(pool.submit(() -> {
                    try {
                        FetchResult fr = fetchHtml(u);
                        synchronized (map) { map.put(u, fr.html == null ? "" : fr.html); }
                    } catch (Exception ignored) {}
                }));
            }
            for (java.util.concurrent.Future<?> f : futures) {
                try { f.get(12, java.util.concurrent.TimeUnit.SECONDS); } catch (Exception ignored) { f.cancel(true); }
            }
        } finally {
            pool.shutdownNow();
        }
        return map.toString();
    }

    private void dismissSelfCheckProgress() {
        AlertDialog d = selfCheckProgress;
        selfCheckProgress = null;
        if (d != null) {
            try { d.dismiss(); } catch (Exception ignored) {}
        }
    }

    private void cancelSelfCheck() {
        selfCheckGen++;
        CountDownLatch latch = selfCheckLatch;
        if (latch != null) latch.countDown();
        dismissSelfCheckProgress();
    }

    private void selfCheckKit() {
        if (currentUrl == null || currentUrl.trim().isEmpty()) { toast("请先打开网页"); return; }
        if (selfCheckProgress != null && selfCheckProgress.isShowing()) {
            cancelSelfCheck();
            toast("已取消自检");
            return;
        }
        final String cfg = kit.toString();
        final String pageSel = kitSel("page");
        final String startUrl = currentUrl;
        final int gen = ++selfCheckGen;
        selfCheckProgress = new AlertDialog.Builder(this)
                .setTitle("多页自检")
                .setMessage("正在测试最多 3 页，可随时取消…")
                .setNegativeButton("取消", (d, w) -> cancelSelfCheck())
                .setOnCancelListener(d -> cancelSelfCheck())
                .show();
        new Thread(() -> {
            List<JSONObject> results = new ArrayList<>();
            List<String> errors = new ArrayList<>();
            String curUrl = startUrl;
            for (int pg = 1; pg <= 3; pg++) {
                if (gen != selfCheckGen) break;
                String html, base;
                if (pg == 1) {
                    html = evalKitJsSync("document.documentElement.outerHTML", SELF_CHECK_JS_TIMEOUT_MS, gen);
                    base = startUrl;
                    if (gen != selfCheckGen) break;
                    if (html == null) {
                        errors.add("第 1 页读取超时（已等待 " + (SELF_CHECK_JS_TIMEOUT_MS / 1000) + " 秒），请等网页加载完成后再试");
                        break;
                    }
                } else {
                    if (curUrl == null || curUrl.isEmpty()) break;
                    try {
                        FetchResult fr = fetchHtml(curUrl);
                        html = fr.html; base = fr.finalUrl;
                    } catch (Exception e) {
                        errors.add("第 " + pg + " 页抓取失败：" + (e.getMessage() == null ? "网络错误" : e.getMessage()));
                        break;
                    }
                }
                if (gen != selfCheckGen) break;
                if (html == null || html.trim().isEmpty()) { errors.add("第 " + pg + " 页为空"); break; }
                String iframeJson = collectIframes(html, base);
                if (gen != selfCheckGen) break;
                JSONObject r = evalKitSelfCheck(html, base, cfg, pageSel, iframeJson, gen);
                if (gen != selfCheckGen) break;
                if (r == null) {
                    errors.add("第 " + pg + " 页自检超时（已等待 " + (SELF_CHECK_JS_TIMEOUT_MS / 1000) + " 秒）");
                    break;
                }
                if (!r.optBoolean("ok", false)) {
                    errors.add("第 " + pg + " 页自检执行失败" + (!r.optString("error", "").isEmpty() ? "：" + r.optString("error") : ""));
                    break;
                }
                try { r.put("page", pg); r.put("url", base); } catch (Exception ignored) {}
                results.add(r);
                String next = r.optString("next", "");
                if (next.isEmpty() || next.equals(curUrl)) break;
                curUrl = next;
            }
            if (gen != selfCheckGen) return;
            final List<JSONObject> finalResults = results;
            final List<String> finalErrors = errors;
            ui.post(() -> {
                if (gen != selfCheckGen) return;
                dismissSelfCheckProgress();
                showSelfCheckDialog(finalResults, finalErrors);
            });
        }).start();
    }

    private void showSelfCheckDialog(List<JSONObject> results, List<String> errors) {
        boolean image = kitHasType("image"), text = kitHasType("text"), video = kitHasType("video");
        String msg = SelfCheckReport.format(results, errors, image, text, video, !kitSel("page").isEmpty());
        new AlertDialog.Builder(this).setTitle("多页自检（最多 3 页）").setMessage(msg)
                .setPositiveButton("关闭", null).show();
    }

    private void generateKitRule() {
        try {
            final String cfg = kit.toString();
            evalJsModule("kit", "window.__SY && window.__SY.buildContent(" + JSONObject.quote(cfg) + ")", rule -> {
                if (rule == null || rule.isEmpty()) { toast("生成内容规则失败"); return; }
                rules().put("ruleContent", rule);
                String desc = rules().get("ruleDescription");
                if (desc != null && !desc.isEmpty()) {
                    rules().remove("ruleDescription");
                    toast("已清空描述规则，否则阅读不会解析正文");
                }
                enableJs = true; loadBase = true;
                clearPick(); saveState(); scrollKit = true; showEdit();
                toast("已生成内容规则");
            });
        } catch (Exception e) { toast("生成内容规则失败：" + e.getMessage()); }
    }
    private String formatKitProbe(JSONObject p) {
        if (p == null) return "";
        if (!p.optBoolean("ok", false)) return p.optString("error", "未统计");
        StringBuilder sb = new StringBuilder("命中 " + p.optInt("nodes", 0) + " 处");
        int count = p.optInt("count", 0);
        String unit = p.optString("unit", "");
        if (count > 0 || !unit.isEmpty()) sb.append(" · ").append(count).append(" ").append(unit);
        if (p.has("items") && p.optInt("items", 0) > 0) sb.append(" · 条目 ").append(p.optInt("items"));
        String note = p.optString("note", "");
        if (!note.isEmpty()) sb.append(" · ").append(note);
        String sample = p.optString("sample", "");
        if (!sample.isEmpty()) { if (sample.length() > 60) sample = sample.substring(0, 60) + "…"; sb.append(" · 样例 ").append(sample); }
        int si = p.optInt("scriptImgs", 0);
        if (si > 0) sb.append(" · 脚本图 ").append(si);
        return sb.toString();
    }
    private void refreshKitStats() {
        if (kitStats.isEmpty()) return;
        final String follow = kit.optJSONObject("follow") == null ? "{}" : kit.optJSONObject("follow").toString();
        JSONArray items = new JSONArray();
        final Map<String, TextView> views = new LinkedHashMap<>();
        for (Map.Entry<String, TextView> e : kitStats.entrySet()) {
            String key = e.getKey();
            String type = key, sel;
            if (key.startsWith("extra:")) {
                int idx;
                try { idx = Integer.parseInt(key.substring(6)); } catch (Exception ex) { continue; }
                JSONObject ex = kitExtraAt(idx);
                if (ex == null) continue;
                type = ex.optString("type", "");
                sel = ex.optString("sel", "");
                if (!kitHasType(type)) continue;
            } else {
                sel = kitSel(key);
            }
            if (sel.isEmpty()) continue;
            try {
                JSONObject it = new JSONObject();
                it.put("key", key); it.put("type", type); it.put("sel", sel);
                items.put(it);
                views.put(key, e.getValue());
            } catch (Exception ignored) {}
        }
        if (items.length() == 0) return;
        evalJsModule("kit", "window.__SY && window.__SY.probeKitBatch ? window.__SY.probeKitBatch("
                + JSONObject.quote(items.toString()) + "," + JSONObject.quote(follow) + ") : '{}'", value -> {
            try {
                JSONArray results = new JSONObject(value).optJSONArray("results");
                if (results != null) {
                    for (int i = 0; i < results.length(); i++) {
                        JSONObject r = results.optJSONObject(i);
                        if (r == null) continue;
                        TextView tv = views.get(r.optString("key", ""));
                        if (tv != null) tv.setText(formatKitProbe(r.optJSONObject("probe")));
                    }
                }
            } catch (Exception ignored) {}
        });
    }
    private void chooseKitExtraType() {
        final String[] keys = {"text", "image", "video"};
        final String[] names = {"文字", "图片", "视频"};
        new AlertDialog.Builder(this).setTitle("添加规则").setItems(names, (d, which) -> {
            String type = keys[which];
            if (!kitHasType(type)) kitToggleType(type);
            JSONArray a = kitExtras();
            try {
                JSONObject e = new JSONObject();
                e.put("type", type);
                e.put("sel", "");
                e.put("attr", "");
                a.put(e);
            } catch (Exception ignored) {}
            saveState();
            scrollKit = true;
            showEdit();
            beginPickExtra(a.length() - 1, type);
        }).show();
    }
    private void beginPickExtra(int idx, String type) {
        JSONObject e = kitExtraAt(idx);
        if (e == null) return;
        String label = kitTypeName(type) + "附加";
        String kind = "text".equals(type) ? "content" : "image".equals(type) ? "image" : "video";
        beginPick("kit." + type, kind, label, idx);
    }
    private void addVideoCaptureSection(LinearLayout box) {
        if (!kitHasType("video")) return;
        TextView cap = new TextView(this);
        cap.setText("真实视频地址（可选）");
        cap.setTextSize(12); cap.setTextColor(color(R.color.label));
        cap.setPadding(0, dp(12), 0, dp(2));
        box.addView(cap);
        String url = kit.optString("videoUrl", "").trim();
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(0, dp(4), 0, dp(4));
        TextView val = new TextView(this);
        val.setText(url.isEmpty() ? "未设置 · 适合 JS 合成/抓包才有的地址；只对当前视频有效" : url);
        val.setTextSize(11); val.setTypeface(Typeface.MONOSPACE);
        val.setTextColor(url.isEmpty() ? 0xFF6D6D6D : color(R.color.txt));
        val.setSingleLine(true); val.setEllipsize(TextUtils.TruncateAt.END);
        val.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        row.addView(val);
        TextView grab = new TextView(this);
        grab.setText(url.isEmpty() ? "抓真实地址" : "重抓");
        grab.setTextSize(11); grab.setTextColor(color(R.color.white));
        grab.setPadding(dp(8), dp(5), dp(8), dp(5));
        grab.setBackgroundResource(R.drawable.bg_panel_button_primary);
        grab.setOnClickListener(v -> startVideoCapture());
        row.addView(grab);
        if (!url.isEmpty()) {
            TextView clr = new TextView(this);
            clr.setText("✕");
            clr.setTextSize(12); clr.setTextColor(color(R.color.warn));
            clr.setPadding(dp(8), dp(5), dp(4), dp(5));
            clr.setOnClickListener(v -> {
                try { kit.put("videoUrl", ""); } catch (Exception ignored) {}
                kitChanged(true);
            });
            row.addView(clr);
        }
        box.addView(row);
        TextView tip = new TextView(this);
        tip.setText("点「抓真实地址」后播放视频几秒；抓到 .m3u8/.mp4 会弹出列表，点一个设为规则里的固定视频地址。");
        tip.setTextSize(10); tip.setTextColor(color(R.color.sub));
        tip.setPadding(0, 0, 0, dp(4));
        box.addView(tip);
    }

    private void startVideoCapture() {
        capturedMedia.clear();
        captureMedia = true;
        toast("开始监听视频请求，请播放视频几秒…");
        ui.postDelayed(() -> { if (captureMedia) showCapturedMediaDialog(); }, 5000);
    }

    private boolean isMediaUrl(String u) {
        if (u == null) return false;
        String l = u.toLowerCase(Locale.US);
        return l.matches(".*\\.(m3u8|mp4|m4v|webm|flv)(?:[?#].*)?$") || l.contains(".m3u8");
    }

    private void showCapturedMediaDialog() {
        captureMedia = false;
        List<String> list = new ArrayList<>(capturedMedia);
        if (list.isEmpty()) { toast("没抓到视频请求；请确认视频已开始播放，再点一次"); return; }
        final String[] labels = new String[list.size()];
        for (int i = 0; i < list.size(); i++) labels[i] = list.get(i);
        new AlertDialog.Builder(this)
                .setTitle("抓到的视频地址（点一个设为真实地址）")
                .setItems(labels, (d, w) -> {
                    try { kit.put("videoUrl", list.get(w)); } catch (Exception ignored) {}
                    toast("已设为固定视频地址（只对当前视频有效）");
                    kitChanged(true);
                })
                .setNegativeButton("取消", null)
                .show();
    }

    private void addAdCleanSection(LinearLayout box) {
        TextView cap = new TextView(this);
        cap.setText("广告清理（网页显示用，不写入正文规则）");
        cap.setTextSize(12); cap.setTextColor(color(R.color.label));
        cap.setPadding(0, dp(12), 0, dp(2));
        box.addView(cap);
        adBlockSwitch = makeSwitch(adBlock, v -> {
            if (adUiSyncing) return;
            adBlock = v;
            saveSettings();
            if (adBlock) applyAdBlockToWebView(false); else disableAdBlockInWebView();
        });
        addSettingRow(box, "广告拦截", "开 = 自动隐藏当前页广告；关 = 不拦截并恢复被隐藏的元素", adBlockSwitch);
        final String host = currentHost();
        if (!host.isEmpty()) {
            adPausedSwitch = makeSwitch(adSitePaused(), v -> {
                if (adUiSyncing) return;
                if (v) adPausedHosts.add(host); else adPausedHosts.remove(host);
                saveSettings();
                if (v) disableAdBlockInWebView(); else applyAdBlockToWebView(false);
            });
            addSettingRow(box, "当前网站暂停", "只暂停 " + host + "，其他网站不受影响", adPausedSwitch);
        }
        LinearLayout row1 = new LinearLayout(this);
        row1.setOrientation(LinearLayout.HORIZONTAL); row1.setPadding(0, dp(4), 0, dp(2));
        row1.addView(adActionButton("点选广告", true, () -> beginAdPick()));
        row1.addView(adActionButton("添加规则", false, () -> showAdRuleDialog(-1)));
        row1.addView(adActionButton("测试", false, () -> showAdTestDialog()));
        box.addView(row1);
        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL); row2.setPadding(0, dp(2), 0, dp(4));
        row2.addView(adActionButton("常用预设", false, () -> showAdPresets()));
        row2.addView(adActionButton("导入规则", false, () -> importAdRules()));
        row2.addView(adActionButton("导出规则", false, () -> exportAdRules()));
        box.addView(row2);

        adDiagView = new TextView(this);
        adDiagView.setTextSize(10); adDiagView.setTextColor(color(R.color.sub));
        adDiagView.setPadding(0, dp(2), 0, dp(6));
        box.addView(adDiagView);
        updateAdDiagView();

        addAdRulesBox(box, host);
        addAdKeepField(box);
        TextView tip = new TextView(this);
        tip.setText("规则只支持选择器；作用范围可以是全部网站或指定域名。点选广告默认只加入当前网站。正文/图片/视频选择器会自动加入保留范围，避免误伤。");
        tip.setTextSize(10); tip.setTextColor(color(R.color.sub));
        tip.setPadding(0, dp(2), 0, dp(4));
        box.addView(tip);
    }

    private void syncAdCleanControls() {
        adUiSyncing = true;
        try {
            if (adBlockSwitch != null) adBlockSwitch.setChecked(adBlock);
            if (adPausedSwitch != null) adPausedSwitch.setChecked(adSitePaused());
        } finally {
            adUiSyncing = false;
        }
    }

    private void syncAdKeepField() {
        if (adKeepEdit == null) return;
        adUiSyncing = true;
        try {
            adKeepEdit.setText(TextUtils.join("\n", adKeep));
        } finally {
            adUiSyncing = false;
        }
    }

    /** Refresh only the ad rule list (and diagnostics), keeping the settings page scroll position. */
    private void refreshAdRulesSection() {
        if (adRulesHost == null || settingsRoot == null || panelContainer == null || settingsRoot.getParent() != panelContainer) {
            if ("settings".equals(panel)) showSettings();
            return;
        }
        final int outerY = settingsScroll != null ? settingsScroll.getScrollY() : settingsScrollY;
        settingsScrollY = outerY;
        renderAdRulesSection(adRulesHost, currentHost());
        updateAdDiagView();
        if (settingsScroll != null) {
            settingsScroll.post(() -> {
                if (settingsScroll != null) settingsScroll.scrollTo(0, outerY);
                settingsScrollY = outerY;
            });
        }
    }

    /** Return from pick flow to the cached settings view without rebuilding it. */
    private void returnToSettings() {
        if (settingsRoot != null && panelContainer != null && settingsRoot.getParent() == panelContainer) {
            panel = "settings";
            setSplitView(false, true);
            setNavSelected(navBox(navSettings));
            banner.setVisibility(View.GONE);
            syncAdCleanControls();
            refreshAdRulesSection();
            final int restoreY = settingsScroll != null ? settingsScroll.getScrollY() : settingsScrollY;
            settingsScrollY = restoreY;
            if (settingsScroll != null) {
                settingsScroll.post(() -> {
                    if (settingsScroll != null) settingsScroll.scrollTo(0, restoreY);
                });
            }
            return;
        }
        showSettings();
    }

    private static final class InnerScrollView extends ScrollView {
        InnerScrollView(Context c) { super(c); }
        @Override public boolean onInterceptTouchEvent(MotionEvent ev) {
            if (ev.getActionMasked() == MotionEvent.ACTION_DOWN && getParent() != null) {
                getParent().requestDisallowInterceptTouchEvent(true);
            }
            return super.onInterceptTouchEvent(ev);
        }
        @Override public boolean onTouchEvent(MotionEvent ev) {
            int a = ev.getActionMasked();
            if ((a == MotionEvent.ACTION_DOWN || a == MotionEvent.ACTION_MOVE) && getParent() != null) {
                getParent().requestDisallowInterceptTouchEvent(true);
            }
            if ((a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) && getParent() != null) {
                getParent().requestDisallowInterceptTouchEvent(false);
            }
            return super.onTouchEvent(ev);
        }
    }

    private void addAdRulesBox(LinearLayout parent, final String host) {
        TextView cap = new TextView(this);
        cap.setText("广告规则（可滚动，按分类切换）");
        cap.setTextSize(11); cap.setTextColor(color(R.color.sub));
        cap.setPadding(0, dp(6), 0, dp(2));
        parent.addView(cap);
        final LinearLayout hostBox = new LinearLayout(this);
        hostBox.setOrientation(LinearLayout.VERTICAL);
        parent.addView(hostBox);
        adRulesHost = hostBox;
        renderAdRulesSection(hostBox, host);
    }

    private void renderAdRulesSection(final LinearLayout hostBox, final String host) {
        if (adRulesInnerScroll != null) adRulesInnerScrollY = adRulesInnerScroll.getScrollY();
        adRuleViews.clear();
        hostBox.removeAllViews();
        final String[] cats = {"all", "other", "here"};
        final String[] labels = {"全站", "个站", "本站"};
        final int[] counts = new int[cats.length];
        for (AdRuleStore.Rule r : adRules.rules()) {
            String c = AdRuleStore.categoryOf(r, host);
            for (int i = 0; i < cats.length; i++) if (cats[i].equals(c)) counts[i]++;
        }
        if (adCategoryTab == null) adCategoryTab = "all";
        boolean valid = false;
        for (String c : cats) if (c.equals(adCategoryTab)) valid = true;
        if (!valid) adCategoryTab = "all";

        LinearLayout tabs = new LinearLayout(this);
        tabs.setOrientation(LinearLayout.HORIZONTAL);
        tabs.setPadding(0, dp(2), 0, dp(4));
        for (int i = 0; i < cats.length; i++) {
            final String cat = cats[i];
            final String label = labels[i];
            boolean selected = cat.equals(adCategoryTab);
            TextView tab = new TextView(this);
            tab.setText(label + " " + counts[i]);
            tab.setTextSize(11);
            tab.setTextColor(color(R.color.white));
            tab.setGravity(Gravity.CENTER);
            tab.setPadding(dp(4), dp(7), dp(4), dp(7));
            tab.setBackgroundResource(selected ? R.drawable.bg_panel_button_primary : R.drawable.bg_panel_button);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
            lp.leftMargin = dp(2); lp.rightMargin = dp(2);
            tab.setLayoutParams(lp);
            tab.setOnClickListener(v -> { adCategoryTab = cat; renderAdRulesSection(hostBox, host); });
            tabs.addView(tab);
        }
        hostBox.addView(tabs);

        final String curCat = adCategoryTab;
        final String curLabel = "all".equals(curCat) ? "全站" : "other".equals(curCat) ? "个站" : "本站";
        final List<AdRuleStore.Rule> selectedRules = new ArrayList<>();
        for (AdRuleStore.Rule r : adRules.rules()) if (curCat.equals(AdRuleStore.categoryOf(r, host))) selectedRules.add(r);

        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setPadding(0, dp(5), 0, dp(3));
        TextView title = new TextView(this);
        title.setText(curLabel + "规则（" + selectedRules.size() + "）");
        title.setTextSize(11); title.setTextColor(color(R.color.label));
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        head.addView(title);
        TextView clear = new TextView(this);
        clear.setText("删除全部");
        clear.setTextSize(10);
        clear.setTextColor(selectedRules.isEmpty() ? color(R.color.sub) : color(R.color.warn));
        clear.setPadding(dp(8), dp(3), dp(4), dp(3));
        clear.setOnClickListener(v -> {
            if (selectedRules.isEmpty()) { toast("该分类没有规则"); return; }
            confirmClearAdCategory(curLabel, selectedRules);
        });
        head.addView(clear);
        hostBox.addView(head);

        InnerScrollView sv = new InnerScrollView(this);
        sv.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(260)));
        sv.setFillViewport(true);
        sv.setNestedScrollingEnabled(false);
        sv.setBackgroundResource(R.drawable.bg_dbgstat);
        LinearLayout listBox = new LinearLayout(this);
        listBox.setOrientation(LinearLayout.VERTICAL);
        listBox.setPadding(dp(8), dp(4), dp(8), dp(6));
        sv.addView(listBox);
        if (selectedRules.isEmpty()) {
            TextView empty = new TextView(this);
            empty.setText("该分类暂无规则");
            empty.setTextSize(10); empty.setTextColor(0xFF6D6D6D);
            empty.setPadding(dp(2), dp(4), 0, dp(4));
            listBox.addView(empty);
        } else {
            for (int i = 0; i < adRules.size(); i++) {
                AdRuleStore.Rule r = adRules.get(i);
                if (curCat.equals(AdRuleStore.categoryOf(r, host))) addAdRuleRow(listBox, i);
            }
        }
        hostBox.addView(sv);
        adRulesInnerScroll = sv;
        final int restoreInnerY = adRulesInnerScrollY;
        sv.post(() -> {
            if (adRulesInnerScroll == sv && restoreInnerY > 0) sv.scrollTo(0, restoreInnerY);
        });
    }

    private void confirmClearAdCategory(final String label, final List<AdRuleStore.Rule> list) {
        new AlertDialog.Builder(this)
                .setTitle("删除「" + label + "」全部规则？")
                .setMessage("将删除 " + list.size() + " 条规则，此操作不可撤销。")
                .setPositiveButton("删除", (d, w) -> {
                    for (AdRuleStore.Rule r : list) if (r != null) adHits.remove(r.id);
                    adRules.removeAll(list);
                    saveSettings();
                    applyAdBlockToWebView(false);
                    refreshAdRulesSection();
                })
                .setNegativeButton("取消", null)
                .show();
    }

    private void addAdRuleRow(LinearLayout container, final int idx) {
        final AdRuleStore.Rule r = adRules.get(idx);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(0, dp(4), 0, dp(4));
        CheckBox cb = new CheckBox(this);
        cb.setChecked(r.enabled);
        cb.setOnCheckedChangeListener((b, v) -> {
            r.enabled = v;
            saveSettings();
            applyAdBlockToWebView(false);
        });
        row.addView(cb);
        TextView tv = new TextView(this);
        tv.setText(adRuleRowLabel(r));
        tv.setTextSize(11); tv.setTypeface(Typeface.MONOSPACE);
        tv.setTextColor(color(R.color.txt));
        tv.setPadding(dp(2), 0, dp(4), 0);
        tv.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        tv.setOnClickListener(v -> {
            int at = adRules.indexOfId(r.id);
            if (at >= 0) showAdRuleDialog(at);
        });
        adRuleViews.put(r.id, tv);
        row.addView(tv);
        TextView del = new TextView(this);
        del.setText("✕");
        del.setTextSize(12); del.setTextColor(color(R.color.warn));
        del.setPadding(dp(8), dp(4), dp(4), dp(4));
        del.setOnClickListener(v -> {
            AdRuleStore.Rule gone = adRules.removeById(r.id);
            if (gone != null) adHits.remove(gone.id);
            saveSettings();
            applyAdBlockToWebView(false);
            refreshAdRulesSection();
        });
        row.addView(del);
        container.addView(row);
    }

    private TextView adActionButton(String text, boolean primary, Runnable r) {
        TextView t = new TextView(this);
        t.setText(text); t.setTextSize(11); t.setTextColor(color(R.color.white));
        t.setGravity(Gravity.CENTER);
        t.setPadding(dp(4), dp(7), dp(4), dp(7));
        t.setBackgroundResource(primary ? R.drawable.bg_panel_button_primary : R.drawable.bg_panel_button);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1);
        lp.leftMargin = dp(2); lp.rightMargin = dp(2);
        t.setLayoutParams(lp);
        t.setOnClickListener(v -> r.run());
        return t;
    }

    private void addAdKeepField(LinearLayout parent) {
        TextView lab = new TextView(this);
        lab.setText("保留元素选择器（不隐藏） · 每行一个；正文/图片/视频选择器会自动保护");
        lab.setTextSize(10); lab.setTextColor(color(R.color.sub));
        lab.setPadding(0, dp(8), 0, dp(2));
        parent.addView(lab);
        EditText et = new EditText(this);
        et.setText(TextUtils.join("\n", adKeep));
        et.setTextSize(12); et.setTextColor(color(R.color.txt));
        et.setHint("例如 #content / .main / article");
        et.setSingleLine(false);
        et.setMaxLines(3);
        et.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        et.setBackgroundResource(R.drawable.bg_input);
        et.setPadding(dp(8), dp(6), dp(8), dp(6));
        adKeepEdit = et;
        et.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) {
                if (adUiSyncing) return;
                adKeep.clear();
                for (String line : s.toString().split("\n")) {
                    String t = line.trim();
                    if (!t.isEmpty() && !adKeep.contains(t)) adKeep.add(t);
                }
                saveSettings();
                scheduleAdApply(700L);
            }
        });
        parent.addView(et);
    }

    private void showAdRuleDialog(final int index) {
        final boolean isNew = index < 0 || index >= adRules.size();
        final AdRuleStore.Rule r = isNew ? new AdRuleStore.Rule("", "", currentHost().isEmpty() ? "*" : currentHost(), true) : adRules.get(index);
        final String editId = r.id;
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(12), dp(6), dp(12), dp(2));
        TextView selLab = new TextView(this);
        selLab.setText("选择器（每行一个，或用逗号分隔）"); selLab.setTextSize(11); selLab.setTextColor(color(R.color.sub));
        box.addView(selLab);
        final EditText selEt = new EditText(this);
        selEt.setText(r.sel); selEt.setTextSize(12); selEt.setTextColor(color(R.color.txt));
        selEt.setHint("#ad / .banner / iframe[src*=\"ad\"]");
        selEt.setSingleLine(false); selEt.setMaxLines(3);
        selEt.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        selEt.setBackgroundResource(R.drawable.bg_input);
        selEt.setPadding(dp(8), dp(6), dp(8), dp(6));
        box.addView(selEt);
        TextView scopeLab = new TextView(this);
        scopeLab.setText("作用网站（* = 全部，或填域名）"); scopeLab.setTextSize(11); scopeLab.setTextColor(color(R.color.sub));
        scopeLab.setPadding(0, dp(8), 0, 2);
        box.addView(scopeLab);
        final EditText scopeEt = new EditText(this);
        scopeEt.setText(r.scope); scopeEt.setTextSize(12); scopeEt.setTextColor(color(R.color.txt));
        scopeEt.setSingleLine(true);
        scopeEt.setHint("* 或 example.com");
        scopeEt.setBackgroundResource(R.drawable.bg_input);
        scopeEt.setPadding(dp(8), dp(6), dp(8), dp(6));
        box.addView(scopeEt);
        final CheckBox en = new CheckBox(this);
        en.setText("启用"); en.setChecked(r.enabled); en.setTextColor(color(R.color.txt)); en.setTextSize(12);
        box.addView(en);
        new AlertDialog.Builder(this)
                .setTitle(isNew ? "添加广告规则" : "编辑广告规则")
                .setView(box)
                .setPositiveButton("保存", (d, w) -> {
                    String sel = selEt.getText().toString().trim();
                    if (sel.isEmpty()) { toast("选择器不能为空"); return; }
                    String scope = AdRuleStore.normalizeScope(scopeEt.getText().toString());
                    String[] parts = sel.split("\\n");
                    String preferredId = null;
                    if (!isNew) {
                        AdRuleStore.Rule old = adRules.removeById(editId);
                        if (old != null) { preferredId = old.id; adHits.remove(old.id); }
                    }
                    boolean first = true;
                    for (String p2 : parts) {
                        if (p2.trim().isEmpty()) continue;
                        adRules.add(p2, scope, en.isChecked(), first ? preferredId : null);
                        first = false;
                    }
                    saveSettings();
                    applyAdBlockToWebView(false);
                    refreshAdRulesSection();
                })
                .setNegativeButton("取消", null)
                .show();
    }

    private void showAdPresets() {
        final String[] names = new String[AD_PRESETS.length];
        for (int i = 0; i < AD_PRESETS.length; i++) names[i] = AD_PRESETS[i][0];
        final boolean[] checked = new boolean[AD_PRESETS.length];
        new AlertDialog.Builder(this)
                .setTitle("常用广告预设（可多选，添加到全部网站）")
                .setMultiChoiceItems(names, checked, (d, which, isChecked) -> checked[which] = isChecked)
                .setPositiveButton("添加", (d, w) -> {
                    int n = 0;
                    for (int i = 0; i < AD_PRESETS.length; i++) if (checked[i]) { adRules.add(AD_PRESETS[i][1], "*", true); n++; }
                    if (n == 0) return;
                    saveSettings();
                    applyAdBlockToWebView(false);
                    refreshAdRulesSection();
                    toast("已添加 " + n + " 条预设规则");
                })
                .setNegativeButton("取消", null)
                .show();
    }

    private void showAdTestDialog() {
        final EditText et = new EditText(this);
        et.setTextSize(12); et.setTextColor(color(R.color.txt));
        et.setHint(".ad / #banner / iframe[src*=\"ad\"]");
        et.setSingleLine(true);
        et.setBackgroundResource(R.drawable.bg_input);
        et.setPadding(dp(8), dp(6), dp(8), dp(6));
        new AlertDialog.Builder(this)
                .setTitle("测试广告选择器")
                .setView(et)
                .setPositiveButton("测试", (d, w) -> testAdSelector(et.getText().toString().trim()))
                .setNegativeButton("取消", null)
                .show();
    }

    private void testAdSelector(String sel) {
        if (sel.isEmpty()) { toast("请填写选择器"); return; }
        if (currentUrl.isEmpty()) { toast("请先打开网页"); return; }
        try {
            webView.evaluateJavascript(AdBlockManager.buildTestJs(sel, effectiveAdKeep()), value -> {
                String raw = decodeJsString(value);
                String msg;
                try {
                    JSONObject o = new JSONObject(raw);
                    if (!o.optBoolean("ok", false)) msg = "选择器无效：" + o.optString("error", "");
                    else {
                        StringBuilder sb = new StringBuilder();
                        sb.append("命中 ").append(o.optInt("count", 0)).append(" 个元素");
                        int k = o.optInt("kept", 0);
                        if (k > 0) sb.append("，白名单/正文保护跳过 ").append(k).append(" 个");
                        JSONArray samples = o.optJSONArray("samples");
                        if (samples != null && samples.length() > 0) {
                            sb.append("\n样例：");
                            for (int i = 0; i < samples.length(); i++) sb.append("\n ").append(samples.optString(i, ""));
                        }
                        msg = sb.toString();
                    }
                } catch (Exception e) { msg = "测试失败"; }
                new AlertDialog.Builder(this).setTitle("测试结果").setMessage(msg).setPositiveButton("知道了", null).show();
            });
        } catch (Exception ignored) {}
    }

    private void exportAdRules() {
        try {
            JSONObject root = adRules.exportObject(adKeep);
            final String json = root.toString(2);
            EditText et = new EditText(this);
            et.setText(json); et.setTextSize(11); et.setTypeface(Typeface.MONOSPACE); et.setTextColor(color(R.color.txt));
            et.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
            et.setBackgroundResource(R.drawable.bg_input);
            et.setPadding(dp(10), dp(10), dp(10), dp(10));
            et.setTextIsSelectable(true);
            LinearLayout box = new LinearLayout(this);
            box.setPadding(dp(14), dp(6), dp(14), 0);
            box.addView(et, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(260)));
            new AlertDialog.Builder(this).setTitle("导出广告规则")
                    .setView(box)
                    .setPositiveButton("复制", (d, w) -> copyText(json))
                    .setNegativeButton("关闭", null).show();
        } catch (Exception e) { toast("导出失败：" + e.getMessage()); }
    }

    private void importAdRules() {
        final EditText et = new EditText(this);
        et.setTextSize(11); et.setTypeface(Typeface.MONOSPACE); et.setTextColor(color(R.color.txt));
        et.setHint("[{\"sel\":\".ad\",\"scope\":\"*\",\"enabled\":true}]");
        et.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        et.setBackgroundResource(R.drawable.bg_input);
        et.setPadding(dp(10), dp(10), dp(10), dp(10));
        LinearLayout box = new LinearLayout(this);
        box.setPadding(dp(14), dp(6), dp(14), 0);
        box.addView(et, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(260)));
        new AlertDialog.Builder(this).setTitle("导入广告规则")
                .setView(box)
                .setPositiveButton("导入", (d, w) -> {
                    String text = et.getText().toString().trim();
                    if (text.isEmpty()) { toast("请粘贴规则 JSON"); return; }
                    try {
                        int n = adRules.importJson(text, adKeep);
                        syncAdKeepField();
                        saveSettings();
                        applyAdBlockToWebView(false);
                        refreshAdRulesSection();
                        toast("已导入 " + n + " 条规则");
                    } catch (Exception e) { toast("导入失败：" + e.getMessage()); }
                })
                .setNegativeButton("取消", null).show();
    }

    private void addKitExtrasSection(LinearLayout box) {
        JSONArray extras = kitExtras();
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setPadding(dp(2), dp(8), dp(2), dp(4));
        TextView title = new TextView(this);
        title.setText("附加规则");
        title.setTextSize(12);
        title.setTextColor(color(R.color.label));
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        head.addView(title);
        TextView add = new TextView(this);
        add.setText("＋ 添加规则");
        add.setTextSize(11);
        add.setTextColor(color(R.color.white));
        add.setGravity(Gravity.CENTER);
        add.setPadding(dp(10), dp(5), dp(10), dp(5));
        add.setBackgroundResource(R.drawable.bg_panel_button_primary);
        add.setOnClickListener(v -> chooseKitExtraType());
        head.addView(add);
        box.addView(head);
        TextView tip = new TextView(this);
        tip.setText("同一类型可加多条；生成时全部合并，适合同一页多种加载方式");
        tip.setTextSize(10);
        tip.setTextColor(color(R.color.sub));
        tip.setPadding(dp(2), 0, dp(2), dp(5));
        box.addView(tip);
        for (int i = 0; i < extras.length(); i++) {
            JSONObject e = extras.optJSONObject(i);
            if (e == null) continue;
            final int idx = i;
            final String type = e.optString("type", "");
            String sel = e.optString("sel", "");
            String at = e.optString("attr", "");
            boolean enabled = kitHasType(type);
            boolean hasSel = !sel.isEmpty();
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(dp(2), dp(6), dp(2), dp(6));
            TextView lab = new TextView(this);
            lab.setText(kitTypeName(type) + " · 附加");
            lab.setTextSize(11);
            lab.setTextColor(enabled ? color(R.color.label) : color(R.color.sub));
            lab.setLayoutParams(new LinearLayout.LayoutParams(dp(92), ViewGroup.LayoutParams.WRAP_CONTENT));
            row.addView(lab);
            TextView val = new TextView(this);
            String show = hasSel ? sel + (at.isEmpty() ? "" : " @" + at) : (enabled ? "点这里到网页添加选择器" : "先勾「" + kitTypeName(type) + "」");
            val.setText(show);
            val.setTextSize(11);
            val.setTypeface(Typeface.MONOSPACE);
            val.setTextColor(hasSel && enabled ? color(R.color.txt) : 0xFF6D6D6D);
            val.setSingleLine(true);
            val.setEllipsize(TextUtils.TruncateAt.END);
            val.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            row.addView(val);
            TextView end = new TextView(this);
            end.setText("✕");
            end.setTextSize(13);
            end.setTextColor(color(R.color.warn));
            end.setPadding(dp(8), dp(3), dp(4), dp(3));
            end.setOnClickListener(v -> {
                try { extras.remove(idx); } catch (Exception ignored) {}
                kitChanged(true);
            });
            row.addView(end);
            row.setOnClickListener(v -> {
                if (!kitHasType(type)) { toast("先勾「" + kitTypeName(type) + "」"); return; }
                beginPickExtra(idx, type);
            });
            box.addView(row);
            if (hasSel && enabled) {
                TextView st = new TextView(this);
                st.setTextSize(10);
                st.setTextColor(color(R.color.sub));
                st.setPadding(dp(96), 0, dp(2), dp(5));
                box.addView(st);
                kitStats.put("extra:" + idx, st);
            }
            View div = new View(this);
            div.setBackgroundColor(color(R.color.line));
            div.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1));
            box.addView(div);
        }
    }

    private View buildKitBox() {
        kitStats.clear();
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(2), dp(10), dp(2), dp(8));
        TextView cap = new TextView(this);
        cap.setText("网页点选 · 点哪个取哪个；没点的那项不会提取");
        cap.setTextSize(11); cap.setTextColor(color(R.color.sub));
        cap.setPadding(0, dp(2), 0, dp(6));
        box.addView(cap);
        LinearLayout hdrRow = new LinearLayout(this);
        hdrRow.setOrientation(LinearLayout.HORIZONTAL);
        hdrRow.setGravity(Gravity.CENTER_VERTICAL);
        hdrRow.setPadding(0, dp(4), 0, dp(4));
        TextView hdrLabel = new TextView(this);
        hdrLabel.setText("请求头");
        hdrLabel.setTextSize(12);
        hdrLabel.setTextColor(color(R.color.label));
        hdrLabel.setLayoutParams(new LinearLayout.LayoutParams(dp(62), ViewGroup.LayoutParams.WRAP_CONTENT));
        hdrRow.addView(hdrLabel);
        TextView hdrVal = new TextView(this);
        String hdrRaw = rules().get("header");
        boolean hdrSet = hdrRaw != null && !hdrRaw.trim().isEmpty();
        hdrVal.setText(hdrSet ? "已设置（可重新提取）" : "未设置");
        hdrVal.setTextSize(11);
        hdrVal.setTextColor(hdrSet ? color(R.color.txt) : 0xFF6D6D6D);
        hdrVal.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        hdrRow.addView(hdrVal);
        kitHeaderStatusView = hdrVal;
        TextView hdrExtract = new TextView(this);
        hdrExtract.setText("提取");
        hdrExtract.setTextSize(11);
        hdrExtract.setTextColor(color(R.color.white));
        hdrExtract.setGravity(Gravity.CENTER);
        hdrExtract.setPadding(dp(10), dp(5), dp(10), dp(5));
        hdrExtract.setBackgroundResource(R.drawable.bg_panel_button_primary);
        hdrExtract.setOnClickListener(v -> extractPageHeaders(null));
        hdrRow.addView(hdrExtract);
        box.addView(hdrRow);

        LinearLayout typeRow = new LinearLayout(this);
        typeRow.setOrientation(LinearLayout.HORIZONTAL);
        typeRow.setGravity(Gravity.CENTER_VERTICAL);
        TextView tl = new TextView(this);
        tl.setText("加载内容"); tl.setTextSize(12); tl.setTextColor(color(R.color.label));
        typeRow.addView(tl);
        String[][] types = {{"text", "文字"}, {"video", "视频"}, {"image", "图片"}};
        for (String[] tt : types) {
            final String tk = tt[0];
            TextView chip = new TextView(this);
            chip.setText(tt[1]); chip.setTextSize(12); chip.setTextColor(color(R.color.white));
            chip.setGravity(Gravity.CENTER);
            chip.setPadding(dp(10), dp(5), dp(10), dp(5));
            chip.setBackgroundResource(kitHasType(tk) ? R.drawable.bg_chip_on : R.drawable.bg_chip);
            LinearLayout.LayoutParams clp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            clp.leftMargin = dp(6);
            chip.setLayoutParams(clp);
            chip.setOnClickListener(v -> { kitToggleType(tk); kitChanged(true); });
            typeRow.addView(chip);
        }
        TextView multi = new TextView(this);
        multi.setText("可多选"); multi.setTextSize(10); multi.setTextColor(color(R.color.sub));
        multi.setPadding(dp(6), 0, 0, 0);
        typeRow.addView(multi);
        box.addView(typeRow);

        List<String> miss = new ArrayList<>();
        if (kitHasType("text") && kitSel("text").isEmpty() && !kitExtraHas("text")) miss.add("文字");
        if (kitHasType("video") && kitSel("video").isEmpty() && !kitExtraHas("video") && kit.optString("videoUrl", "").trim().isEmpty()) miss.add("视频");
        if (kitHasType("image") && kitSel("image").isEmpty() && !kitExtraHas("image")) miss.add("图片");
        if (!miss.isEmpty()) {
            TextView mw = new TextView(this);
            StringBuilder ms = new StringBuilder();
            for (int i = 0; i < miss.size(); i++) { if (i > 0) ms.append(" / "); ms.append(miss.get(i)); }
            mw.setText(ms + " 还没点选 → 生成的规则里不会有这一项（不会拿整页去猜）");
            mw.setTextSize(11); mw.setTextColor(color(R.color.warn));
            mw.setPadding(0, dp(4), 0, dp(4));
            box.addView(mw);
        }

        String[][] picks = {
            {"jump", "跳转页", "", "可选 · 点「通往播放页的链接」（详情页 → 播放页）"},
            {"text", "文字", "先勾「文字」", "必点 · 到网页点选正文容器"},
            {"video", "视频", "先勾「视频」", "可选 · 点 video / iframe 或容器；不点会从页面脚本里找 m3u8"},
            {"ep", "选集", "先勾视频", "可选 · 点任意一集（同样结构取全集）"},
            {"line", "线路", "", "可选 · 点一条线路的容器（如第一组选集）或其中链接"},
            {"image", "图片", "先勾「图片」", "必点 · 到网页点一张图（同类结构自动取全部）"},
            {"page", "翻页", "", "可选 · 点页码那一排（不点 = 不分页）"}
        };
        for (String[] p : picks) {
            final String sub = p[0], label = p[1], why = p[2], hint = p[3];
            boolean showRow = true;
            if ("text".equals(sub)) showRow = kitHasType("text");
            else if ("image".equals(sub)) showRow = kitHasType("image");
            else if ("video".equals(sub) || "ep".equals(sub) || "line".equals(sub)) showRow = kitHasType("video");
            if (!showRow) continue;
            boolean enabled0 = true;
            if ("text".equals(sub)) enabled0 = kitHasType("text");
            else if ("image".equals(sub)) enabled0 = kitHasType("image");
            else if ("video".equals(sub)) enabled0 = kitHasType("video");
            else if ("ep".equals(sub)) enabled0 = kitHasType("video");
            final boolean enabled = enabled0;
            String sel = kitSel(sub);
            String at = kitAttr(sub);
            boolean hasSel = !sel.isEmpty();
            final String kind = "text".equals(sub) ? "content" : "image".equals(sub) ? "image"
                    : "video".equals(sub) ? "video" : "page".equals(sub) ? "next" : "link";
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            row.setGravity(Gravity.CENTER_VERTICAL);
            row.setPadding(dp(2), dp(7), dp(2), dp(7));
            TextView lab = new TextView(this);
            lab.setText(label); lab.setTextSize(12); lab.setTextColor(enabled ? color(R.color.label) : color(R.color.sub));
            lab.setLayoutParams(new LinearLayout.LayoutParams(dp(78), ViewGroup.LayoutParams.WRAP_CONTENT));
            row.addView(lab);
            TextView val = new TextView(this);
            String show = hasSel ? sel + (at.isEmpty() ? "" : " @" + at) : (enabled ? hint : why);
            val.setText(show); val.setTextSize(11); val.setTypeface(Typeface.MONOSPACE);
            val.setTextColor(hasSel && enabled ? color(R.color.txt) : 0xFF6D6D6D);
            val.setSingleLine(true); val.setEllipsize(TextUtils.TruncateAt.END);
            val.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
            row.addView(val);
            if (enabled) {
                TextView auto = new TextView(this);
                auto.setText("自动");
                auto.setTextSize(11);
                auto.setTextColor(enabled ? color(R.color.label) : color(R.color.sub));
                auto.setPadding(dp(6), dp(3), dp(6), dp(3));
                auto.setOnClickListener(v -> {
                    if (!enabled) { toast(why); return; }
                    autoPick("kit." + sub, kind, label);
                });
                row.addView(auto);
            }
            TextView end = new TextView(this);
            end.setText(hasSel && enabled ? "✕" : "›");
            end.setTextSize(13); end.setTextColor(hasSel && enabled ? color(R.color.warn) : color(R.color.sub));
            end.setPadding(dp(8), dp(3), dp(4), dp(3));
            if (hasSel && enabled) {
                end.setOnClickListener(v -> { kitClear(sub); kitChanged(true); });
            }
            row.addView(end);
            row.setOnClickListener(v -> {
                if (!enabled) { toast(why); return; }
                beginPick("kit." + sub, kind, label);
            });
            box.addView(row);
            if (hasSel && enabled) {
                TextView st = new TextView(this);
                st.setTextSize(10); st.setTextColor(color(R.color.sub));
                st.setPadding(dp(80), 0, dp(2), dp(5));
                box.addView(st);
                kitStats.put(sub, st);
            }
            View div = new View(this);
            div.setBackgroundColor(color(R.color.line));
            div.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1));
            box.addView(div);
        }

        addKitExtrasSection(box);
        addVideoCaptureSection(box);

        boolean video = kitHasType("video");
        boolean text = kitHasType("text");
        boolean both = text && (kitHasType("image") || video);
        if (text) addSettingRow(box, "文字只取首页", both ? "多类型共存时生效" : "勾了文字 + 图片/视频才需要选", makeSwitch(kit.optBoolean("textFirstPageOnly", true), v -> {
            try { kit.put("textFirstPageOnly", v); } catch (Exception ignored) {}
            kitChanged(true);
        }));
        if (kitHasType("image")) addSettingRow(box, "图片升 HTTPS", "Android 9+ 默认拦明文图片", makeSwitch(kit.optBoolean("httpsImg", true), v -> {
            try { kit.put("httpsImg", v); } catch (Exception ignored) {}
            kitChanged(true);
        }));
        if (kitHasType("image")) addSettingRow(box, "功能球", "图片右下角统计/暂停按钮", makeSwitch(kit.optBoolean("hud", true), v -> {
            try { kit.put("hud", v); } catch (Exception ignored) {}
            kitChanged(true);
        }));
        JSONObject f0 = kit.optJSONObject("follow");
        if (f0 == null) { try { f0 = new JSONObject().put("jump", 1).put("line", 1).put("auto", true); kit.put("follow", f0); } catch (Exception ignored) {} }
        final JSONObject follow = f0;
        if (video) addSettingRow(box, "自动识别播放页", "关掉后按序号手选跳转/线路", makeSwitch(follow.optBoolean("auto", true), v -> {
            try { follow.put("auto", v); } catch (Exception ignored) {}
            kitChanged(true);
        }));

        Button test3 = new Button(this);
        test3.setText("测试 3 页");
        test3.setTextSize(13); test3.setTextColor(color(R.color.white)); test3.setAllCaps(false);
        test3.setBackgroundResource(R.drawable.bg_panel_button);
        LinearLayout.LayoutParams t3lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42));
        t3lp.topMargin = dp(8);
        test3.setLayoutParams(t3lp);
        test3.setOnClickListener(v -> selfCheckKit());
        box.addView(test3);

        Button gen = new Button(this);
        gen.setText(isKitRule() ? "重新生成内容规则" : "生成内容规则");
        gen.setTextSize(13); gen.setTextColor(color(R.color.white)); gen.setAllCaps(false);
        gen.setBackgroundResource(R.drawable.bg_panel_button_primary);
        LinearLayout.LayoutParams glp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42));
        glp.topMargin = dp(8);
        gen.setLayoutParams(glp);
        gen.setOnClickListener(v -> generateKitRule());
        box.addView(gen);

        TextView note = new TextView(this);
        String rc = rules().get("ruleContent");
        if (rc == null || rc.isEmpty()) note.setText("勾好类型 + 到网页点选元素，再点下面按钮生成");
        else if (isKitRule()) note.setText("当前内容规则由生成器生成：" + kitDescription() + "（描述规则会阻止正文解析，生成时会自动清空）");
        else note.setText("当前内容规则是手写的，点下面按钮会覆盖它");
        note.setTextSize(11); note.setTextColor(color(R.color.sub));
        note.setPadding(0, dp(6), 0, dp(4));
        box.addView(note);

        box.post(this::refreshKitStats);
        return box;
    }

    private void showSettings() {
        rememberEditScroll();
        if (settingsScroll != null) settingsScrollY = settingsScroll.getScrollY();
        panel = "settings";
        clearPick();
        setSplitView(false, true);
        setNavSelected(navBox(navSettings));
        adRulesHost = null;
        adDiagView = null;
        adRuleViews.clear();
        adRulesInnerScroll = null;
        adRulesInnerScrollY = 0;
        adBlockSwitch = null;
        adPausedSwitch = null;
        adKeepEdit = null;
        panelContainer.removeAllViews();
        LinearLayout rootBox = new LinearLayout(this);
        rootBox.setOrientation(LinearLayout.VERTICAL);
        rootBox.setLayoutParams(new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        settingsRoot = rootBox;
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setBackgroundColor(color(R.color.title));
        head.setPadding(dp(10), 0, dp(8), 0);
        head.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42)));
        TextView title = new TextView(this);
        title.setText("设置");
        title.setTextSize(15); title.setTextColor(color(R.color.white));
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        TextView backWeb = headButton("‹ 网页");
        backWeb.setOnClickListener(v -> showWeb());
        head.addView(backWeb);
        head.addView(title);
        rootBox.addView(head);
        ScrollView scroll = new ScrollView(this);
        settingsScroll = scroll;
        scroll.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(14), dp(10), dp(14), dp(16));
        addSection(box, "网页预览");
        addSettingRow(box, "预览模式", "快照剥脚本；原样跑脚本；直出直接加载真实网址", makeSpinner(new String[]{"快照", "原样", "直出"}, previewMode.equals("snap") ? 0 : previewMode.equals("raw") ? 1 : 2, idx -> {
            previewMode = idx == 0 ? "snap" : idx == 1 ? "raw" : "live";
            saveSettings();
            if (!currentUrl.isEmpty()) loadUrl(currentUrl, false);
        }));
        addSettingRow(box, "抓取模式", "静态 = 直接 HTTP 抓取；渲染 = 用 WebView 执行脚本", makeSpinner(new String[]{"静态抓取", "渲染模式"}, fetchMode.equals("static") ? 0 : 1, idx -> {
            fetchMode = idx == 0 ? "static" : "render";
            saveSettings();
            if (!currentUrl.isEmpty()) loadUrl(currentUrl, false);
        }));
        addSection(box, "交互模式");
        addSettingRow(box, "与网页交互", "开 = 正常浏览；关 = 不跳转", makeSwitch(interact, v -> { interact = v; saveSettings(); }));
        addSettingRow(box, "点击网页链接", "点链接时在新标签打开，保留当前页面状态", makeSwitch(allowJump, v -> { allowJump = v; saveSettings(); }));
        addSettingRow(box, "启用 JavaScript", "对应订阅源正文页的启用 JavaScript", makeSwitch(enableJs, v -> { enableJs = v; saveSettings(); }));
        addSettingRow(box, "加载 BaseUrl", "相对 URL 以当前页为基准补全", makeSwitch(loadBase, v -> { loadBase = v; saveSettings(); }));
        addSettingRow(box, "提取前审核元素", "点元素后先弹出审核页，确认后才生成规则", makeSwitch(inspectOn, v -> { inspectOn = v; saveSettings(); }));
        addSettingRow(box, "安全点选", "开 = 点选时遮罩拦截页面点击/广告跳转，并穿透全屏浮层；关 = 旧版直接点选", makeSwitch(safePick, v -> { safePick = v; saveSettings(); }));
        addAdCleanSection(box);
        addSection(box, "阅读 App 调试");
        addEditSetting(box, "App 主机 IP", "同一台手机填 127.0.0.1", host, v -> { host = v; saveSettings(); });
        addEditSetting(box, "端口", "阅读 Web 服务默认 1122", port, v -> { port = v; saveSettings(); });
        addEditSetting(box, "调试端口", "WebSocket 调试口，默认端口 + 1", wsPort, v -> { wsPort = v; saveSettings(); });
        TextView tip = new TextView(this);
        tip.setText("推送 = 写入阅读；调试 = 只验证，不会写入。调试前请先推送当前源。");
        tip.setTextSize(11); tip.setTextColor(color(R.color.sub)); tip.setPadding(0, dp(12), 0, 0);
        box.addView(tip);
        scroll.addView(box);
        rootBox.addView(scroll);
        panelContainer.addView(rootBox);
        final int restoreY = settingsScrollY;
        scroll.post(() -> { if (settingsScroll == scroll && restoreY > 0) scroll.scrollTo(0, restoreY); });
    }

    private void addSection(LinearLayout parent, String text) {
        TextView t = new TextView(this);
        t.setText(text); t.setTextSize(13); t.setTextColor(color(R.color.label));
        t.setPadding(0, dp(14), 0, dp(4));
        parent.addView(t);
    }
    private void addSettingRow(LinearLayout parent, String title, String desc, View control) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(2), dp(10), dp(2), dp(10));
        LinearLayout left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);
        left.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        TextView t = new TextView(this);
        t.setText(title); t.setTextSize(14); t.setTextColor(color(R.color.txt));
        left.addView(t);
        TextView d = new TextView(this);
        d.setText(desc); d.setTextSize(11); d.setTextColor(color(R.color.sub));
        d.setPadding(0, dp(2), 0, 0);
        left.addView(d);
        row.addView(left);
        row.addView(control);
        parent.addView(row);
        View line = new View(this);
        line.setBackgroundColor(color(R.color.line));
        line.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1));
        parent.addView(line);
    }
    private Spinner makeSpinner(String[] items, int selected, IntCb cb) {
        Spinner sp = new Spinner(this);
        ArrayAdapter<String> ad = new ArrayAdapter<String>(this, android.R.layout.simple_spinner_item, items);
        ad.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        sp.setAdapter(ad);
        sp.setSelection(selected);
        sp.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            boolean first = true;
            @Override public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                if (first) {
                    first = false;
                    if (position == selected) return;
                }
                cb.on(position);
            }
            @Override public void onNothingSelected(AdapterView<?> parent) {}
        });
        return sp;
    }
    private interface BoolCb { void on(boolean v); }
    private interface StrCb { void on(String v); }
    private interface IntCb { void on(int v); }
    private Switch makeSwitch(boolean checked, BoolCb cb) {
        Switch sw = new Switch(this);
        sw.setChecked(checked);
        sw.setOnCheckedChangeListener((b, v) -> cb.on(v));
        return sw;
    }
    private void addEditSetting(LinearLayout parent, String title, String desc, String value, StrCb cb) {
        EditText et = new EditText(this);
        et.setText(value); et.setTextSize(12); et.setTextColor(color(R.color.txt));
        et.setBackgroundResource(R.drawable.bg_input);
        et.setPadding(dp(8), dp(6), dp(8), dp(6));
        et.setSingleLine(true);
        et.setInputType(title.contains("IP") ? InputType.TYPE_CLASS_TEXT : InputType.TYPE_CLASS_NUMBER);
        et.setLayoutParams(new LinearLayout.LayoutParams(dp(130), dp(38)));
        et.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) { cb.on(s.toString().trim()); }
        });
        addSettingRow(parent, title, desc, et);
    }

    private void showReaderPreview() {
        if (webView == null || currentUrl == null || currentUrl.trim().isEmpty()) {
            toast("请先打开正文页");
            return;
        }
        String rc = rules().get("ruleContent");
        if ("rss".equals(mode)) {
            boolean useKit = rc == null || rc.trim().isEmpty() || isKitRule();
            if (useKit) {
                ensureBridgeModule("kit", () -> {
                    try {
                        evalJsModule("kit", "window.__SY && window.__SY.buildContent(" + JSONObject.quote(kit.toString()) + ")", rule -> {
                            if (rule == null || rule.trim().isEmpty()) {
                                toast("请先在内容套件里选好正文/图片/视频");
                                return;
                            }
                            executeReaderRule(rule);
                        });
                    } catch (Exception e) { showReaderError("生成阅读预览失败：" + e.getMessage()); }
                });
            } else if (rc.trim().toLowerCase(Locale.US).startsWith("<js>")) {
                executeReaderRule(rc);
            } else {
                runRuleReaderPreview(rc);
            }
            return;
        }
        String rule = rules().get("ruleContent.content");
        if (rule == null || rule.trim().isEmpty()) rule = rc;
        if (rule == null || rule.trim().isEmpty()) {
            toast("请先在「正文」填写或生成内容规则");
            return;
        }
        if (rule.trim().toLowerCase(Locale.US).startsWith("<js>")) executeReaderRule(rule);
        else runRuleReaderPreview(rule);
    }

    private void runRuleReaderPreview(String rule) {
        ensureBridgeModule("pick", () -> {
            String js = "window.__SY && window.__SY.readerContent ? window.__SY.readerContent("
                    + JSONObject.quote(rule) + ") : JSON.stringify({ok:false,error:'阅读预览接口未加载'})";
            evalJs(js, value -> {
                try {
                    JSONObject o = new JSONObject(value);
                    if (!o.optBoolean("ok", false)) {
                        showReaderError(o.optString("error", "未命中正文元素"));
                        return;
                    }
                    String html = o.optString("html", "");
                    if (html.trim().isEmpty()) {
                        showReaderError("规则未产出正文内容");
                        return;
                    }
                    showReaderMode(html, o.optBoolean("isHtml", true));
                } catch (Exception e) { showReaderError("阅读预览解析失败：" + e.getMessage()); }
            });
        });
    }

    private void executeReaderRule(String rule) {
        try {
            String js = "(function(rule){try{"
                    + "var code=String(rule||'').replace(/^<js>\\s*/i,'').replace(/<\\/js>\\s*$/i,'');"
                    + "var src=document.documentElement?document.documentElement.outerHTML:'';"
                    + "var java={ajax:function(){return '';}};"
                    + "var fn=new Function('src','baseUrl','java',code+';\\nreturn typeof result !== \"undefined\" ? result : \"\";');"
                    + "var out=String(fn(src, location.href, java)||'');"
                    + "return JSON.stringify({ok:true,html:out});"
                    + "}catch(e){return JSON.stringify({ok:false,error:String(e&&e.message||e)});}})("
                    + JSONObject.quote(rule) + ")";
            evalJs(js, value -> {
                try {
                    JSONObject o = new JSONObject(value);
                    if (!o.optBoolean("ok", false)) {
                        showReaderError(o.optString("error", "正文规则执行失败"));
                        return;
                    }
                    String html = o.optString("html", "");
                    if (html.trim().isEmpty()) {
                        showReaderError("规则未命中正文内容，请先打开正文页并检查内容规则");
                        return;
                    }
                    showReaderMode(html, true);
                } catch (Exception e) { showReaderError("阅读预览解析失败：" + e.getMessage()); }
            });
        } catch (Exception e) { showReaderError("阅读预览失败：" + e.getMessage()); }
    }

    private String escapeReaderText(String s) {
        return String.valueOf(s == null ? "" : s)
                .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    private void showReaderMode(String contentHtml, boolean isHtml) {
        final String body = isHtml ? contentHtml
                : "<pre class=\"rp-plain\">" + escapeReaderText(contentHtml) + "</pre>";
        final String html = "<!DOCTYPE html><html><head><meta charset=\"utf-8\">"
                + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
                + "<style>"
                + "html,body{margin:0;padding:0;background:#111;color:#ddd}"
                + "body{padding:14px 14px 44px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:17px;line-height:1.8;word-break:break-word}"
                + "img,video{max-width:100%;height:auto;border-radius:4px}"
                + "p{margin:0 0 1em}a{color:#e08a4a}"
                + "pre.rp-plain{white-space:pre-wrap;word-break:break-word;font-family:inherit;font-size:16px;line-height:1.8;margin:0}"
                + ".rp-tag{color:#e08a4a;font-size:14px;margin-bottom:10px}"
                + "</style></head><body>" + body
                + "<script>document.querySelectorAll('img[data-src],img[data-original],img[data-lazy-src]').forEach(function(i){var s=i.getAttribute('data-src')||i.getAttribute('data-original')||i.getAttribute('data-lazy-src');if(s&&!i.getAttribute('src'))i.src=s;});</script>"
                + "</body></html>";
        final Dialog dialog = new Dialog(this, android.R.style.Theme_Black_NoTitleBar_Fullscreen);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xFF111111);
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setBackgroundColor(0xFF1A1A1A);
        head.setPadding(dp(10), dp(4), dp(8), dp(4));
        LinearLayout.LayoutParams hlp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42));
        head.setLayoutParams(hlp);
        TextView title = new TextView(this);
        String name = rules().get("rss".equals(mode) ? "sourceName" : "bookSourceName");
        title.setText("阅读模式" + (name == null || name.trim().isEmpty() ? "" : " · " + name));
        title.setTextSize(15); title.setTextColor(color(R.color.white));
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        head.addView(title);
        TextView close = new TextView(this);
        close.setText("关闭");
        close.setTextSize(12); close.setTextColor(color(R.color.white));
        close.setPadding(dp(10), dp(6), dp(10), dp(6));
        close.setBackgroundResource(R.drawable.bg_panel_button);
        close.setOnClickListener(v -> dialog.dismiss());
        head.addView(close);
        root.addView(head);
        final WebView reader = new WebView(this);
        reader.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        reader.setBackgroundColor(0xFF111111);
        WebSettings ws = reader.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setLoadWithOverviewMode(true);
        ws.setUseWideViewPort(true);
        reader.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) { return true; }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
        });
        root.addView(reader);
        dialog.setContentView(root);
        dialog.setOnShowListener(d -> {
            Window w = dialog.getWindow();
            if (w != null) {
                w.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
                w.setBackgroundDrawable(new ColorDrawable(0xFF111111));
            }
        });
        dialog.setOnDismissListener(d -> { try { reader.stopLoading(); reader.destroy(); } catch (Exception ignored) {} });
        dialog.show();
        try { reader.loadDataWithBaseURL(currentUrl, html, "text/html", "utf-8", null); }
        catch (Exception e) { showReaderError("阅读预览加载失败：" + e.getMessage()); }
    }

    private void showReaderError(String msg) {
        new AlertDialog.Builder(this).setTitle("阅读模式").setMessage(msg)
                .setPositiveButton("关闭", null).show();
    }

    private void showJsonDialog() {
        String json;
        try { json = buildJsonString(); } catch (Exception e) { toast("生成失败：" + e.getMessage()); return; }
        EditText et = new EditText(this);
        et.setText(json); et.setTextSize(11); et.setTypeface(Typeface.MONOSPACE); et.setTextColor(color(R.color.txt));
        et.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        et.setBackgroundResource(R.drawable.bg_input);
        et.setPadding(dp(10), dp(10), dp(10), dp(10));
        et.setTextIsSelectable(true);
        LinearLayout box = new LinearLayout(this);
        box.setPadding(dp(16), dp(8), dp(16), 0);
        box.addView(et, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(300)));
        new AlertDialog.Builder(this).setTitle(("rss".equals(mode) ? "订阅源" : "书源") + " JSON 预览")
            .setView(box).setPositiveButton("复制", (d, w) -> copyText(json))
            .setNeutralButton("导出", (d, w) -> exportJson()).setNegativeButton("关闭", null).show();
    }
    private String buildJsonString() throws Exception {
        JSONObject src = "rss".equals(mode) ? SourceJson.buildRss(rules(), enabled, singleUrl, cookieJar, enableJs, loadBase)
                : SourceJson.buildBook(rules(), enabled, cookieJar);
        return SourceJson.toJson(src);
    }
    private String buildExportJsonString() throws Exception {
        JSONObject src = "rss".equals(mode) ? SourceJson.buildRss(rules(), enabled, singleUrl, cookieJar, enableJs, loadBase)
                : SourceJson.buildBook(rules(), enabled, cookieJar);
        return SourceJson.toExport(src);
    }
    private void copyText(String s) {
        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        cm.setPrimaryClip(ClipData.newPlainText("拾源", s));
    }
    private void exportJson() {
        String json;
        try { json = buildExportJsonString(); } catch (Exception e) { toast("生成失败：" + e.getMessage()); return; }
        String name = (rules().get("rss".equals(mode) ? "sourceName" : "bookSourceName"));
        if (name == null || name.trim().isEmpty()) name = "拾源";
        name = name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        if (name.length() > 40) name = name.substring(0, 40);
        String filename = name + ".json";
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                android.content.ContentValues v = new android.content.ContentValues();
                v.put("_display_name", filename);
                v.put("mime_type", "application/json");
                v.put("relative_path", "Download/拾源");
                Uri uri = getContentResolver().insert(Uri.parse("content://media/external/downloads"), v);
                if (uri == null) throw new IOException("无法创建文件");
                OutputStream os = getContentResolver().openOutputStream(uri);
                os.write(json.getBytes("UTF-8")); os.close();
                toast("已导出到 下载/拾源/" + filename);
            } else {
                java.io.File dir = new java.io.File(android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS), "拾源");
                if (!dir.exists()) dir.mkdirs();
                java.io.File out = new java.io.File(dir, filename);
                java.io.FileOutputStream fos = new java.io.FileOutputStream(out);
                fos.write(json.getBytes("UTF-8")); fos.close();
                toast("已导出到 " + out.getAbsolutePath());
            }
        } catch (Exception e) { toast("导出失败：" + e.getMessage()); }
    }

    private void importDialog() {
        EditText et = new EditText(this);
        et.setHint("粘贴书源 / 订阅源 JSON（数组或单对象）");
        et.setTextSize(11); et.setTypeface(Typeface.MONOSPACE); et.setTextColor(color(R.color.txt));
        et.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
        et.setBackgroundResource(R.drawable.bg_input);
        et.setPadding(dp(10), dp(10), dp(10), dp(10));
        LinearLayout box = new LinearLayout(this);
        box.setPadding(dp(16), dp(8), dp(16), 0);
        box.addView(et, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(300)));
        new AlertDialog.Builder(this).setTitle("导入源").setView(box)
            .setPositiveButton("导入", (d, w) -> importSource(et.getText().toString()))
            .setNegativeButton("取消", null).show();
    }

    private void importSource(String text) {
        try {
            JSONObject o = SourceJson.parseFirst(text);
            boolean isBook = SourceJson.isBook(o);
            mode = isBook ? "book" : "rss";
            group = "basic";
            Map<String, String> flat = SourceJson.toFlatMap(o, isBook);
            rules().clear(); rules().putAll(flat);
            enabled = o.optBoolean("enabled", true);
            singleUrl = o.optBoolean("singleUrl", false);
            cookieJar = o.optBoolean("enabledCookieJar", true);
            enableJs = o.optBoolean("enableJs", false);
            loadBase = o.optBoolean("loadWithBaseUrl", true);
            String u = SourceJson.urlOf(o, isBook);
            if (u != null && !u.isEmpty()) {
                if (!u.matches("(?i)^https?://.*")) u = originOf(u) + (u.startsWith("/") ? u.substring(1) : u);
                urlInput.setText(u);
                currentUrl = u;
                loadUrl(u, true);
            }
            editScrollY = 0;
            showEdit();
            saveState();
            toast("已导入 " + (isBook ? "书源" : "订阅源"));
        } catch (Exception e) { toast("导入失败：" + e.getMessage()); }
    }

    private void saveState() {
        try {
            JSONObject o = new JSONObject();
            o.put("rss", new JSONObject(rssRules));
            o.put("book", new JSONObject(bookRules));
            o.put("kit", kit);
            o.put("mode", mode);
            o.put("url", currentUrl);
            o.put("group", group);
            prefs.edit().putString("state", o.toString()).apply();
        } catch (Exception ignored) {}
    }
    private void loadState() {
        try {
            String s = prefs.getString("state", "");
            if (s.isEmpty()) return;
            JSONObject o = new JSONObject(s);
            loadMap(o.optJSONObject("rss"), rssRules);
            loadMap(o.optJSONObject("book"), bookRules);
            if (o.has("kit")) kit = o.getJSONObject("kit");
            if (kit.optJSONArray("types") == null || kit.optJSONArray("types").length() == 0) {
                try { kit.put("types", new JSONArray().put("image")); } catch (Exception ignored) {}
            }
            mode = o.optString("mode", "rss");
            currentUrl = o.optString("url", "");
            group = o.optString("group", "basic");
        } catch (Exception ignored) {}
    }
    private void loadMap(JSONObject o, Map<String, String> m) {
        if (o == null) return;
        java.util.Iterator<String> it = o.keys();
        while (it.hasNext()) { String k = it.next(); m.put(k, o.optString(k, "")); }
    }
    private void saveSettings() {
        adConfigVersion++;
        prefs.edit().putString("previewMode", previewMode).putString("fetchMode", fetchMode)
            .putBoolean("interact", interact).putBoolean("allowJump", allowJump)
            .putBoolean("enableJs", enableJs).putBoolean("loadBase", loadBase)
            .putBoolean("inspectOn", inspectOn).putBoolean("safePick", safePick).putBoolean("adBlock", adBlock).putString("adRules", adRules.toJson()).putString("adKeep", new JSONArray(adKeep).toString()).putString("adPaused", new JSONArray(adPausedHosts).toString()).putString("host", host).putString("port", port)
            .putString("wsPort", wsPort).putBoolean("enabled", enabled).putBoolean("singleUrl", singleUrl)
            .putBoolean("cookieJar", cookieJar).apply();
    }
    private void loadSettings() {
        try {
            try { new java.io.File(getFilesDir(), "source-backups.json").delete(); } catch (Exception ignored) {}
            previewMode = prefs.getString("previewMode", "snap");
            fetchMode = prefs.getString("fetchMode", "static");
            interact = prefs.getBoolean("interact", true);
            allowJump = prefs.getBoolean("allowJump", true);
            enableJs = prefs.getBoolean("enableJs", false);
            loadBase = prefs.getBoolean("loadBase", true);
            inspectOn = prefs.getBoolean("inspectOn", true);
            // 安全点选改为默认关闭；一次性把旧版本默认值 true 迁移为 false，之后尊重用户手动开启。
            if (!prefs.getBoolean("safePickDefaultOffV1", false)) {
                safePick = false;
                prefs.edit().putBoolean("safePickDefaultOffV1", true).putBoolean("safePick", false).apply();
            } else {
                safePick = prefs.getBoolean("safePick", false);
            }
            adBlock = prefs.getBoolean("adBlock", true);
            boolean adRulesMigrated = prefs.contains("adRules")
                    ? adRules.load(prefs.getString("adRules", ""), "")
                    : adRules.load("", prefs.getString("adSel", ""));
            if (adRulesMigrated || prefs.contains("adSel") || prefs.contains("adImg") || prefs.contains("adText")) {
                android.content.SharedPreferences.Editor ae = prefs.edit();
                if (adRulesMigrated) ae.putString("adRules", adRules.toJson());
                ae.remove("adSel").remove("adImg").remove("adText").apply();
            }
            adKeep.clear();
            try {
                JSONArray ka = new JSONArray(prefs.getString("adKeep", "[]"));
                for (int i = 0; i < ka.length(); i++) { String v = ka.optString(i, "").trim(); if (!v.isEmpty()) adKeep.add(v); }
            } catch (Exception ignored) {}
            adPausedHosts.clear();
            try {
                JSONArray pa = new JSONArray(prefs.getString("adPaused", "[]"));
                for (int i = 0; i < pa.length(); i++) { String v = pa.optString(i, "").trim().toLowerCase(Locale.US); if (!v.isEmpty()) adPausedHosts.add(v); }
            } catch (Exception ignored) {}
            host = prefs.getString("host", "127.0.0.1");
            port = prefs.getString("port", "1122");
            wsPort = prefs.getString("wsPort", "");
            enabled = prefs.getBoolean("enabled", true);
            singleUrl = prefs.getBoolean("singleUrl", false);
            cookieJar = prefs.getBoolean("cookieJar", true);
            splitRatio = Math.max(0.15f, Math.min(0.85f, prefs.getFloat("splitRatio", 0.5f)));
        } catch (Throwable t) {
            // 旧版本/异常数据可能把同一个 key 存成不同类型，读取会抛 ClassCastException；
            // 这里退回字段默认值，避免启动即崩溃。
            Log.e("ShiYuan", "读取设置失败，使用默认值", t);
        }
    }

    private void loadUrl(String raw, boolean newTab) {
        String u = normalizeUrl(raw);
        if (u.isEmpty()) { toast("请先填写网址"); return; }
        WebTab cur = activeTab();
        if (newTab && cur != null && u.equals(cur.url)) newTab = false;
        clearPick();
        WebTab tab;
        if (newTab) {
            if (cur == null || !cur.url.isEmpty() || cur.loading) tab = createTabAfterCurrent();
            else tab = cur;
        } else {
            tab = cur != null ? cur : createTabAfterCurrent();
        }
        tab.url = u;
        tab.baseUrl = u;
        tab.title = "";
        tab.charset = "utf-8";
        tab.bytes = 0;
        tab.status = "加载中…";
        tab.loading = true;
        final int seq = ++tab.seq;
        activateTab(tab, false);
        currentUrl = u;
        baseUrl = u;
        urlInput.setText(u);
        webPlaceholder.setVisibility(View.GONE);
        webProgress.setVisibility(View.VISIBLE);
        setStatus("加载中…");
        if ("live".equals(previewMode) || "render".equals(fetchMode)) {
            tab.view.loadUrl(u, webHeaders());
            return;
        }
        new Thread(() -> {
            try {
                FetchResult fr = fetchHtml(u);
                if (seq != tab.seq) return;
                String html = "snap".equals(previewMode) ? sanitizeHtml(fr.html) : fr.html;
                final String finalUrl = fr.finalUrl, cs = fr.charset, finalHtml = html;
                final int bytes = fr.bytes;
                runOnUiThread(() -> {
                    if (seq != tab.seq || !tabs.contains(tab)) return;
                    tab.url = finalUrl;
                    tab.baseUrl = finalUrl;
                    tab.charset = cs;
                    tab.bytes = bytes;
                    tab.status = ("snap".equals(previewMode) ? "快照" : "原样") + " · " + (bytes / 1024) + " KB · " + cs;
                    tab.view.loadDataWithBaseURL(finalUrl, finalHtml, "text/html", cs, null);
                    if (tab == activeTab()) {
                        currentUrl = finalUrl;
                        baseUrl = finalUrl;
                        urlInput.setText(finalUrl);
                        charset = cs;
                        pageBytes = bytes;
                        setStatus(tab.status);
                    }
                });
            } catch (Exception e) {
                if (seq != tab.seq) return;
                runOnUiThread(() -> {
                    if (seq != tab.seq) return;
                    tab.loading = false;
                    tab.status = "抓取失败";
                    if (tab == activeTab()) {
                        webProgress.setVisibility(View.GONE);
                        setStatus("抓取失败");
                        toast("抓取失败：" + e.getMessage());
                    }
                });
            }
        }).start();
    }
    private Map<String, String> webHeaders() {
        Map<String, String> h = new HashMap<>();
        h.put("User-Agent", headerValue("User-Agent", DEFAULT_UA));
        String ref = headerValue("Referer", "");
        if (!ref.isEmpty()) h.put("Referer", ref);
        return h;
    }
    private static boolean skipCapturedHeader(String key) {
        if (key == null) return true;
        String k = key.toLowerCase(Locale.US);
        if (k.startsWith("sec-") && !k.startsWith("sec-ch-")) return true;
        if (k.startsWith("if-") || k.startsWith("proxy-")
                || k.startsWith("access-control-")) return true;
        return "accept-encoding".equals(k) || "connection".equals(k) || "host".equals(k)
                || "content-length".equals(k) || "content-type".equals(k)
                || "transfer-encoding".equals(k) || "range".equals(k)
                || "cache-control".equals(k) || "pragma".equals(k)
                || "upgrade-insecure-requests".equals(k) || "dnt".equals(k) || "te".equals(k);
    }
    private static String canonicalHeaderName(String key) {
        String k = key == null ? "" : key.toLowerCase(Locale.US);
        if ("user-agent".equals(k)) return "User-Agent";
        if ("accept".equals(k)) return "Accept";
        if ("accept-language".equals(k)) return "Accept-Language";
        if ("referer".equals(k)) return "Referer";
        if ("origin".equals(k)) return "Origin";
        if ("cookie".equals(k)) return "Cookie";
        if ("authorization".equals(k)) return "Authorization";
        if ("x-requested-with".equals(k)) return "X-Requested-With";
        return k;
    }
    private static String safeHeaderValue(String value) {
        if (value == null) return "";
        return value.replace("\r", "").replace("\n", "").trim();
    }
    private void extractPageHeaders(Field f) {
        String url = currentUrl == null ? "" : currentUrl.trim();
        if (url.isEmpty() && webView != null) {
            try {
                String vu = webView.getUrl();
                if (vu != null) url = vu.trim();
            } catch (Exception ignored) {}
        }
        if (url.isEmpty() || url.startsWith("about:")) {
            toast("请先打开网页，再提取请求头");
            return;
        }
        String host = hostOf(url).toLowerCase(Locale.US);
        Map<String, String> h = new LinkedHashMap<>();
        Map<String, String> cap = capturedReqHeaders.get(host);
        if (cap != null) {
            synchronized (cap) {
                h.putAll(cap);
            }
        }
        if (webView != null) {
            try {
                String ua = webView.getSettings().getUserAgentString();
                if (ua != null && !ua.trim().isEmpty()) h.put("user-agent", ua.trim());
            } catch (Exception ignored) {}
        }
        try {
            String cookie = CookieManager.getInstance().getCookie(url);
            if (cookie != null && !cookie.trim().isEmpty()) h.put("cookie", cookie);
        } catch (Exception ignored) {}
        if (!h.containsKey("accept")) h.put("accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
        if (!h.containsKey("accept-language")) h.put("accept-language", "zh-CN,zh;q=0.9,en;q=0.6");

        final Map<String, String> publicHeaders = new LinkedHashMap<>();
        final Map<String, String> optionalHeaders = new LinkedHashMap<>();
        for (Map.Entry<String, String> e : h.entrySet()) {
            String k = e.getKey();
            if (k == null || skipCapturedHeader(k)) continue;
            String v = safeHeaderValue(e.getValue());
            if (v.isEmpty()) continue;
            if (isPublicExtractedHeader(k)) publicHeaders.put(k, v);
            else optionalHeaders.put(k, v);
        }
        if (optionalHeaders.isEmpty()) {
            writeExtractedHeaders(publicHeaders, false);
            return;
        }
        final String[] keys = optionalHeaders.keySet().toArray(new String[0]);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(16), dp(8), dp(16), dp(4));
        TextView msg = new TextView(this);
        msg.setText("公共请求头会自动写入。以下含个人信息或自定义令牌，默认不加入；需要时勾选：");
        msg.setTextSize(12);
        msg.setTextColor(color(R.color.sub));
        msg.setPadding(0, 0, 0, dp(6));
        box.addView(msg);
        final CheckBox master = new CheckBox(this);
        master.setText("包含个人信息 / 自定义请求头（Cookie、Authorization、令牌等）");
        master.setTextSize(12);
        master.setTextColor(color(R.color.txt));
        master.setChecked(false);
        box.addView(master);
        ScrollView sv = new ScrollView(this);
        LinearLayout list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        final List<CheckBox> boxes = new ArrayList<>();
        for (int i = 0; i < keys.length; i++) {
            CheckBox cb = new CheckBox(this);
            cb.setText(canonicalHeaderName(keys[i]) + "："
                    + previewHeaderValue(optionalHeaders.get(keys[i])));
            cb.setTextSize(11);
            cb.setTextColor(color(R.color.txt));
            cb.setChecked(false);
            cb.setEnabled(false);
            cb.setPadding(0, dp(2), 0, dp(2));
            list.addView(cb);
            boxes.add(cb);
        }
        sv.addView(list);
        sv.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(180)));
        box.addView(sv);
        master.setOnCheckedChangeListener((b, isChecked) -> {
            for (CheckBox cb : boxes) {
                cb.setEnabled(isChecked);
                cb.setChecked(isChecked);
            }
        });
        new AlertDialog.Builder(this)
                .setTitle("提取请求头")
                .setView(box)
                .setPositiveButton("写入", (d, w) -> {
                    Map<String, String> chosen = new LinkedHashMap<>(publicHeaders);
                    boolean any = false;
                    if (master.isChecked()) {
                        for (int i = 0; i < keys.length; i++) {
                            if (boxes.get(i).isChecked()) {
                                chosen.put(keys[i], optionalHeaders.get(keys[i]));
                                any = true;
                            }
                        }
                    }
                    writeExtractedHeaders(chosen, any);
                })
                .setNegativeButton("取消", null)
                .show();
    }
    private static boolean isPublicExtractedHeader(String key) {
        if (key == null) return false;
        String k = key.toLowerCase(Locale.US);
        return "user-agent".equals(k) || "accept".equals(k) || "accept-language".equals(k)
                || "referer".equals(k) || "origin".equals(k) || "x-requested-with".equals(k)
                || k.startsWith("sec-ch-");
    }
    private static String previewHeaderValue(String value) {
        String v = safeHeaderValue(value);
        return v.length() > 80 ? v.substring(0, 80) + "…" : v;
    }
    private void writeExtractedHeaders(Map<String, String> h, boolean withOptional) {
        JSONObject out = new JSONObject();
        Set<String> used = new HashSet<>();
        String[] preferred = {"user-agent", "accept", "accept-language", "referer",
                "origin", "x-requested-with", "cookie"};
        try {
            for (String k : preferred) {
                String v = safeHeaderValue(h.get(k));
                if (v.isEmpty()) continue;
                out.put(canonicalHeaderName(k), v);
                used.add(k);
            }
            for (Map.Entry<String, String> e : h.entrySet()) {
                String k = e.getKey();
                if (k == null || used.contains(k) || skipCapturedHeader(k)) continue;
                String v = safeHeaderValue(e.getValue());
                if (v.isEmpty()) continue;
                String name = canonicalHeaderName(k);
                if (out.has(name)) continue;
                out.put(name, v);
            }
        } catch (Exception ignored) {}
        if (out.length() == 0) {
            toast("没有提取到请求头");
            return;
        }
        rules().put("header", out.toString());
        saveState();
        updateEditFieldRow("header");
        refreshKitHeaderStatus();
        toast("已提取网页请求头：" + out.length() + " 项"
                + (withOptional ? "（含所选附加头）" : "（仅公共头）"));
    }
    private String headerValue(String key, String def) {
        String raw = rules().get("header");
        if (raw == null || raw.trim().isEmpty()) return def;
        try {
            JSONObject o = new JSONObject(raw);
            String v = o.optString(key, "");
            return v.isEmpty() ? def : v;
        } catch (Exception e) { return def; }
    }
    private Map<String, String> fetchHeaders(String url) {
        return fetchHeaders(url, rules().get("header"));
    }
    private Map<String, String> fetchHeaders(String url, String headerRaw) {
        Map<String, String> h = new LinkedHashMap<>();
        h.put("User-Agent", DEFAULT_UA);
        h.put("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8");
        h.put("Accept-Language", "zh-CN,zh;q=0.9,en;q=0.6");
        String raw = headerRaw;
        if (raw != null && !raw.trim().isEmpty()) {
            try {
                JSONObject o = new JSONObject(raw);
                java.util.Iterator<String> it = o.keys();
                while (it.hasNext()) { String k = it.next(); h.put(k, o.optString(k, "")); }
            } catch (Exception ignored) {}
        }
        String cookie = CookieManager.getInstance().getCookie(url);
        if (cookie != null && !cookie.isEmpty()) h.put("Cookie", cookie);
        return h;
    }
    private static final class FetchResult { String html, finalUrl, charset; int bytes, status; }
    private FetchResult fetchHtml(String url) throws IOException {
        return fetchHtml(url, rules().get("header"));
    }
    private FetchResult fetchHtml(String url, String headerRaw) throws IOException {
        HttpURLConnection conn = null;
        InputStream in = null;
        try {
            conn = (HttpURLConnection) new URL(url).openConnection();
            conn.setInstanceFollowRedirects(true);
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(25000);
            conn.setRequestMethod("GET");
            for (Map.Entry<String, String> e : fetchHeaders(url, headerRaw).entrySet()) conn.setRequestProperty(e.getKey(), e.getValue());
            conn.connect();
            int code = conn.getResponseCode();
            in = code >= 400 ? conn.getErrorStream() : conn.getInputStream();
            byte[] data = readAll(in, MAX_FETCH_BYTES);
            String ct = conn.getContentType();
            String cs = detectCharset(ct, data);
            FetchResult fr = new FetchResult();
            fr.bytes = data.length;
            fr.status = code;
            fr.charset = cs;
            fr.finalUrl = conn.getURL().toString();
            fr.html = new String(data, Charset.forName(cs));
            return fr;
        } finally {
            if (in != null) try { in.close(); } catch (Exception ignored) {}
            if (conn != null) try { conn.disconnect(); } catch (Exception ignored) {}
        }
    }
    private byte[] readAll(InputStream in, int maxBytes) throws IOException {
        if (in == null) return new byte[0];
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n, total = 0;
        while ((n = in.read(buf)) > 0) {
            total += n;
            if (total > maxBytes) throw new IOException("响应超过上限（" + maxBytes + " 字节）");
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }
    private String detectCharset(String ct, byte[] data) {
        String cs = "";
        if (ct != null) {
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?i)charset\\s*=\\s*[\"']?([\\w-]+)").matcher(ct);
            if (m.find()) cs = m.group(1);
        }
        if (cs.isEmpty()) {
            String head = new String(data, 0, Math.min(data.length, 4096), Charset.forName("ISO-8859-1"));
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?i)<meta[^>]+charset\\s*=\\s*[\"']?([\\w-]+)").matcher(head);
            if (m.find()) cs = m.group(1);
        }
        try { if (!cs.isEmpty()) Charset.forName(cs); else cs = "utf-8"; } catch (Exception e) { cs = "utf-8"; }
        return cs;
    }
    private String sanitizeHtml(String html) {
        String s = html;
        try {
            s = s.replaceAll("(?is)<script\\b[^>]*>.*?</script\\s*>", "");
            s = s.replaceAll("(?is)<script\\b[^>]*/>", "");
            s = s.replaceAll("(?is)\\son[a-z]+\\s*=\\s*(\"[^\"]*\"|'[^']*'|[^\\s>]+)", "");
        } catch (Exception ignored) {}
        return s;
    }

    private String readAsset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[8192]; int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return new String(out.toByteArray(), "UTF-8");
        } catch (Exception e) { return ""; }
    }
    private void resetBridgeState() {
        bridgeGen++;
        bridgeInjected = false;
        bridgeLoading = false;
        bridgeModules.clear();
        bridgeModuleLoading.clear();
        bridgeModuleWaiters.clear();
        bridgeReadyWaiters.clear();
    }
    private void injectBridge() {
        if (bridgeInjected || bridgeLoading) return;
        if (bridgeJs == null) bridgeJs = readAsset("bridge.js");
        if (bridgeJs == null || bridgeJs.isEmpty()) return;
        bridgeLoading = true;
        final int gen = bridgeGen;
        webView.evaluateJavascript(bridgeJs, v -> {
            if (gen != bridgeGen) return;
            bridgeLoading = false;
            bridgeInjected = true;
            syncBridge();
            List<Runnable> wait = new ArrayList<>(bridgeReadyWaiters);
            bridgeReadyWaiters.clear();
            for (Runnable r : wait) r.run();
        });
    }
    private void ensureBridgeCore(Runnable done) {
        if (bridgeInjected) { done.run(); return; }
        if (webView == null) return;
        if (currentUrl.isEmpty()) {
            String u = webView.getUrl();
            if (u == null || u.isEmpty() || u.startsWith("about:")) return;
            WebTab tab = activeTab();
            if (tab != null) updateTabUrl(tab, u);
        }
        if (bridgeLoading) { bridgeReadyWaiters.add(done); return; }
        bridgeReadyWaiters.add(done);
        injectBridge();
    }
    private void ensureBridgeModule(String name, Runnable done) {
        ensureBridgeCore(() -> ensureBridgeModuleReady(name, done));
    }
    private void ensureBridgeModuleReady(String name, Runnable done) {
        if (bridgeModules.contains(name)) { done.run(); return; }
        if (bridgeModuleLoading.contains(name)) {
            List<Runnable> wait = bridgeModuleWaiters.get(name);
            if (wait == null) { wait = new ArrayList<>(); bridgeModuleWaiters.put(name, wait); }
            wait.add(done);
            return;
        }
        String code = readAsset("bridge_" + name + ".js");
        if (code == null || code.isEmpty()) return;
        bridgeModuleLoading.add(name);
        bridgeModuleWaiters.put(name, new ArrayList<>());
        final int gen = bridgeGen;
        webView.evaluateJavascript(code, v -> {
            if (gen != bridgeGen) return;
            bridgeModuleLoading.remove(name);
            bridgeModules.add(name);
            done.run();
            List<Runnable> wait = bridgeModuleWaiters.remove(name);
            if (wait != null) for (Runnable r : wait) r.run();
        });
    }
    private void syncBridge() {
        if (!bridgeInjected) return;
        try {
            JSONObject st = new JSONObject();
            st.put("url", currentUrl); st.put("baseUrl", baseUrl); st.put("mode", mode);
            JSONObject all = new JSONObject();
            all.put("rss", new JSONObject(rssRules)); all.put("book", new JSONObject(bookRules));
            st.put("rules", all); st.put("kit", kit); st.put("ctype", "text");
            webView.evaluateJavascript("window.__SY && window.__SY.sync(" + JSONObject.quote(st.toString()) + ")", null);
        } catch (Exception ignored) {}
    }
    private String decodeJsString(String v) {
        if (v == null || v.equals("null")) return "";
        try { Object o = new JSONTokener(v).nextValue(); return o instanceof String ? (String) o : String.valueOf(o); }
        catch (Exception e) { return v; }
    }

    private boolean isAdPick() { return pickPurpose == PickPurpose.AD; }

    private void clearPick() { clearPick(false); }
    private void clearPick(boolean skipPreviewClear) {
        if (!skipPreviewClear && isAdPick()) clearAdPreviewInWebView();
        picking = false;
        pickPurpose = PickPurpose.RULE;
        pickReturnPanel = "edit";
        pendingKey = null; pendingKind = null; pendingLabel = null; pendingExtraIndex = -1; pickInfo = null;
        treeExpanded.clear();
        inspectorFull = false;
        banner.setVisibility(View.GONE);
        if (bridgeInjected) webView.evaluateJavascript("window.__SY && window.__SY.endPick && window.__SY.endPick()", null);
    }
    private void cancelPick() {
        String ret = pickReturnPanel;
        clearPick();
        if ("settings".equals(ret)) returnToSettings(); else showWeb();
    }
    private void beginPick(String key, String kind, String label) { beginPick(key, kind, label, -1); }
    private void beginPick(String key, String kind, String label, int extraIndex) {
        beginPick(key, kind, label, extraIndex, PickPurpose.RULE, "edit", false);
    }
    private void beginPick(String key, String kind, String label, int extraIndex,
                           PickPurpose purpose, String returnPanel, boolean allowAd) {
        if (currentUrl.isEmpty()) { toast("请先打开网页"); return; }
        pickPurpose = purpose;
        pickReturnPanel = returnPanel == null || returnPanel.isEmpty() ? "edit" : returnPanel;
        pendingKey = key; pendingKind = kind; pendingLabel = label; pendingExtraIndex = extraIndex; picking = true; pickInfo = null;
        treeExpanded.clear();
        inspectorFull = false;
        showWeb();
        bannerText.setText(purpose == PickPurpose.AD
                ? "正在拾取广告元素 · 请点击要删除的广告"
                : "正在为 " + label + " 拾取 · 请点击网页上的元素");
        banner.setVisibility(View.VISIBLE);
        syncBridge();
        try {
            JSONObject p = new JSONObject();
            p.put("key", key); p.put("kind", kind); p.put("label", label); p.put("mode", mode); p.put("safePick", safePick);
            if (allowAd) p.put("pickAd", true);
            final String pj = p.toString();
            ensureBridgeModule("pick", () -> webView.evaluateJavascript("window.__SY && window.__SY.beginPick(" + JSONObject.quote(pj) + ")", null));
        } catch (Exception ignored) {}
    }
    private void addAdSelector(String rule) {
        String sel = String.valueOf(rule == null ? "" : rule).trim();
        if (sel.startsWith("@css:")) sel = sel.substring(5).trim();
        if (sel.isEmpty()) { toast("没有选中有效广告元素"); return; }
        String host = currentHost();
        String scope = host.isEmpty() ? "*" : host;
        adRules.add(sel, scope, true);
        saveSettings();
        toast("已加入广告清理（" + ("*".equals(scope) ? "全部网站" : "仅 " + scope) + "）");
        applyAdBlockToWebView(false);
    }
    private void beginAdPick() {
        if (currentUrl.isEmpty()) { toast("请先打开网页"); return; }
        beginPick("__ad", "ad", "广告", -1, PickPurpose.AD, "settings", true);
    }
    private void fetchPickInfo() {
        ensureBridgeModule("pick", () -> webView.evaluateJavascript("window.__SY && window.__SY.getPickInfo ? window.__SY.getPickInfo() : '{}'", value -> {
            String s = decodeJsString(value);
            try { pickInfo = new JSONObject(s); } catch (Exception e) { pickInfo = new JSONObject(); }
            treeExpanded.clear();
            treeExpanded.add(0);
            if (inspectOn || isAdPick()) showInspector(); else confirmPick();
        }));
    }
    private interface JsCb { void on(String value); }
    private void evalJs(String js, JsCb cb) {
        if (!bridgeInjected) { if (cb != null) cb.on(""); return; }
        webView.evaluateJavascript(js, v -> {
            String s = decodeJsString(v);
            ui.post(() -> { if (cb != null) cb.on(s); });
        });
    }
    private void evalJsModule(String module, String js, JsCb cb) {
        ensureBridgeModule(module, () -> evalJs(js, cb));
    }
    private void ensurePickAuto(Runnable done) {
        ensureBridgeModule("pick", () -> ensureBridgeModule("pick_auto", done));
    }
    private void callJs(String js, Runnable after) {
        if (currentUrl.isEmpty()) return;
        ensureBridgeModule("pick", () -> webView.evaluateJavascript(js, v -> ui.post(() -> { if (after != null) after.run(); })));
    }

    private TextView inspectorButton(String text, Runnable r) {
        TextView t = new TextView(this);
        t.setText(text); t.setTextSize(12); t.setTextColor(color(R.color.white));
        t.setGravity(Gravity.CENTER);
        t.setBackgroundResource(R.drawable.bg_panel_button);
        t.setPadding(0, 0, 0, 0);
        t.setOnClickListener(v -> r.run());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(36), dp(36));
        lp.leftMargin = dp(4);
        t.setLayoutParams(lp);
        return t;
    }

    private String treeClosing(JSONObject it) {
        String tag = it == null ? "" : it.optString("tag", "");
        if (tag.isEmpty()) {
            String label = it == null ? "" : it.optString("label", "");
            int end = label.indexOf(' ');
            int gt = label.indexOf('>');
            if (end < 0 || (gt >= 0 && gt < end)) end = gt;
            if (end > 1) tag = label.substring(1, end);
        }
        return tag.isEmpty() ? "" : "</" + tag + ">";
    }
    private void renderTreeRange(LinearLayout treeBox, JSONArray items, int start, int end, int depth) {
        int i = start;
        while (i < end) {
            JSONObject it = items.optJSONObject(i);
            if (it == null) { i++; continue; }
            int d = it.optInt("depth", 0);
            if (d < depth) break;
            if (d > depth) { i++; continue; }
            int childStart = i + 1;
            int childEnd = childStart;
            while (childEnd < end) {
                JSONObject c = items.optJSONObject(childEnd);
                int cd = c == null ? -1 : c.optInt("depth", 0);
                if (cd <= d) break;
                childEnd++;
            }
            boolean has = childEnd > childStart;
            boolean open = !has || treeExpanded.contains(i);
            boolean collapsed = has && !open;
            addTreeRow(treeBox, it, i, d, has, open, collapsed);
            if (has && open) {
                renderTreeRange(treeBox, items, childStart, childEnd, d + 1);
                addTreeClosing(treeBox, it, d);
            }
            i = childEnd;
        }
    }
    private void addTreeRow(LinearLayout treeBox, JSONObject it, final int index, int depth, boolean hasChildren, boolean open, boolean collapsed) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(4) + depth * dp(14), 0, dp(4), 0);
        if (hasChildren) {
            final TextView toggle = new TextView(this);
            toggle.setText(open ? "−" : "+");
            toggle.setTextSize(11);
            toggle.setTextColor(color(R.color.sub));
            toggle.setGravity(Gravity.CENTER);
            toggle.setIncludeFontPadding(false);
            toggle.setPadding(0, 0, 0, 0);
            toggle.setBackgroundResource(R.drawable.bg_tree_toggle);
            toggle.setLayoutParams(new LinearLayout.LayoutParams(dp(17), dp(17)));
            toggle.setOnClickListener(v -> {
                if (treeExpanded.contains(index)) treeExpanded.remove(index); else treeExpanded.add(index);
                showInspector();
            });
            row.addView(toggle);
        } else {
            View spacer = new View(this);
            spacer.setLayoutParams(new LinearLayout.LayoutParams(dp(17), dp(17)));
            row.addView(spacer);
        }
        SpannableStringBuilder line = new SpannableStringBuilder();
        String label = it.optString("label", "");
        line.append(highlightTag(label));
        if (collapsed) {
            line.append(" …");
            String closing = treeClosing(it);
            if (!closing.isEmpty()) line.append(highlightTag(closing));
        }
        TextView labelView = new TextView(this);
        labelView.setText(line);
        labelView.setTextSize(10);
        labelView.setTypeface(Typeface.MONOSPACE);
        labelView.setSingleLine(true);
        labelView.setTextColor(color(R.color.txt));
        labelView.setPadding(dp(4), dp(3), dp(4), dp(3));
        labelView.setOnClickListener(v -> callJs("window.__SY && window.__SY.selectTreeNode(" + index + ")", this::fetchPickInfo));
        row.addView(labelView, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        treeBox.addView(row);
    }
    private void addTreeClosing(LinearLayout treeBox, JSONObject it, int depth) {
        TextView closing = new TextView(this);
        closing.setText(highlightTag(treeClosing(it)));
        closing.setTextSize(10);
        closing.setTypeface(Typeface.MONOSPACE);
        closing.setSingleLine(true);
        closing.setTextColor(color(R.color.txt));
        closing.setPadding(dp(25) + depth * dp(14), dp(3), dp(4), dp(3));
        treeBox.addView(closing);
    }

    private void showInspector() {
        if (pickInfo == null) return;
        if (isAdPick()) clearAdPreviewInWebView();
        panel = "inspector";
        applyInspectorSplit();
        banner.setVisibility(View.VISIBLE);
        setNavSelected(navBox(navEdit));
        panelContainer.removeAllViews();
        LinearLayout rootBox = new LinearLayout(this);
        rootBox.setOrientation(LinearLayout.VERTICAL);
        rootBox.setLayoutParams(new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        JSONObject spec = pickInfo.optJSONObject("spec");
        if (spec == null) spec = new JSONObject();
        String method = pickInfo.optString("method", "element");
        final String rule = pickInfo.optString("rule", "");
        final boolean showHtml = pickInfo.optBoolean("showHtml", false);
        JSONObject probe = pickInfo.optJSONObject("probe");
        final JSONArray results = probe == null ? null : probe.optJSONArray("results");
        final int totalResults = probe == null ? 0 : probe.optInt("total", probe.optInt("count", 0));
        final String probeNote = probe == null ? "" : probe.optString("note", "");

        // 第 1 层：功能区（保持原样）
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(color(R.color.title));
        bar.setPadding(dp(6), dp(4), dp(6), dp(4));
        bar.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(48)));
        final JSONArray attrList0 = pickInfo.optJSONArray("presentAttrs");
        final JSONArray attrList = attrList0 != null ? attrList0 : pickInfo.optJSONArray("attrs");
        String curMethod = method;
        String curAttr = pickInfo.optString("attr", "");
        boolean explicit = pickInfo.optBoolean("explicit", false);
        String recMethod = pickInfo.optString("recommendedMethod", "");
        if (recMethod.isEmpty()) recMethod = spec.optString("default", curMethod);
        String recAttr = pickInfo.optString("recommendedAttr", curAttr);
        List<String> labels = new ArrayList<>();
        List<String> optMethodList = new ArrayList<>();
        List<String> optAttrList = new ArrayList<>();
        List<Integer> optKindList = new ArrayList<>();
        labels.add("推荐"); optMethodList.add(recMethod); optAttrList.add("attr".equals(recMethod) ? recAttr : ""); optKindList.add(0);
        labels.add("text"); optMethodList.add("text"); optAttrList.add(""); optKindList.add(1);
        labels.add("href"); optMethodList.add("attr"); optAttrList.add("href"); optKindList.add(2);
        Set<String> attrSeen = new HashSet<>();
        attrSeen.add("href");
        if (attrList != null) {
            for (int j = 0; j < attrList.length(); j++) {
                String a = attrList.optString(j);
                if (a == null || a.isEmpty() || attrSeen.contains(a)) continue;
                attrSeen.add(a);
                labels.add(a); optMethodList.add("attr"); optAttrList.add(a); optKindList.add(3);
            }
        }
        int sel = 0;
        if (explicit) {
            if ("text".equals(curMethod)) sel = 1;
            else if ("attr".equals(curMethod) && "href".equalsIgnoreCase(curAttr)) sel = 2;
            else if ("attr".equals(curMethod)) {
                sel = -1;
                for (int i = 3; i < optKindList.size(); i++) {
                    if (optKindList.get(i) == 3 && curAttr.equals(optAttrList.get(i))) { sel = i; break; }
                }
                if (sel < 0) sel = 2;
            } else sel = 0;
        }
        final String[] optionLabels = labels.toArray(new String[0]);
        final String[] optionMethods = optMethodList.toArray(new String[0]);
        final String[] optionAttrs = optAttrList.toArray(new String[0]);
        final int selFinal = sel;
        Spinner methodSpinner = new Spinner(this);
        ArrayAdapter<String> ma = new ArrayAdapter<String>(this, android.R.layout.simple_spinner_item, optionLabels) {
            @Override public View getView(int position, View convertView, ViewGroup parent) {
                TextView tv = (TextView) super.getView(position, convertView, parent);
                tv.setTextSize(12);
                tv.setTextColor(color(R.color.txt));
                tv.setSingleLine(true);
                tv.setEllipsize(TextUtils.TruncateAt.END);
                return tv;
            }
        };
        ma.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        methodSpinner.setAdapter(ma);
        methodSpinner.setSelection(sel);
        methodSpinner.setLayoutParams(new LinearLayout.LayoutParams(0, dp(36), 1.7f));
        methodSpinner.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            boolean first = true;
            @Override public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                if (first) {
                    first = false;
                    if (position == selFinal) return;
                }
                String m = optionMethods[position];
                String a = optionAttrs[position];
                String js;
                if (optKindList.get(position) == 0) {
                    js = "window.__SY && window.__SY.setMethod(" + JSONObject.quote(m) + ") && window.__SY.setAttr(" + JSONObject.quote(a) + ")";
                } else {
                    js = "window.__SY && window.__SY.setExtract(" + JSONObject.quote(m) + "," + JSONObject.quote(a) + ")";
                }
                callJs(js, MainActivity.this::fetchPickInfo);
            }
            @Override public void onNothingSelected(AdapterView<?> parent) {}
        });
        bar.addView(methodSpinner);
        bar.addView(inspectorButton(showHtml ? "H" : "源", () -> callJs("window.__SY && window.__SY.setShowHtml(" + (!showHtml) + ")", this::fetchPickInfo)));
        bar.addView(inspectorButton("选", () -> showRelatedDialog("children")));
        bar.addView(inspectorButton("父", () -> callJs("window.__SY && window.__SY.move('parent')", this::fetchPickInfo)));
        bar.addView(inspectorButton("子", () -> callJs("window.__SY && window.__SY.move('firstChild')", this::fetchPickInfo)));
        View barGap = new View(this);
        barGap.setLayoutParams(new LinearLayout.LayoutParams(0, 1, 0.8f));
        bar.addView(barGap);
        TextView fullBtn = inspectorButton("全", () -> { inspectorFull = !inspectorFull; showInspector(); });
        if (inspectorFull) fullBtn.setBackgroundResource(R.drawable.bg_panel_button_primary);
        bar.addView(fullBtn);
        bar.addView(inspectorButton("×", this::closeInspector));
        rootBox.addView(bar);

        // 第 2 层：规则区（一行：左边当前规则，右边父/同/子）
        LinearLayout ruleRow = new LinearLayout(this);
        ruleRow.setOrientation(LinearLayout.HORIZONTAL);
        ruleRow.setGravity(Gravity.CENTER_VERTICAL);
        ruleRow.setBackgroundColor(color(R.color.card));
        ruleRow.setPadding(dp(8), dp(4), dp(8), dp(4));
        ruleRow.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(48)));
        TextView ruleView = new TextView(this);
        ruleView.setText(rule);
        ruleView.setTextSize(11);
        ruleView.setTypeface(Typeface.MONOSPACE);
        ruleView.setTextColor(color(R.color.txt));
        ruleView.setSingleLine(true);
        ruleView.setEllipsize(TextUtils.TruncateAt.END);
        ruleView.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        ruleRow.addView(ruleView);
        if ("video".equals(pendingKind)) ruleRow.addView(inspectorButton("荐", this::showAutoCandidatesForCurrent));
        ruleRow.addView(inspectorButton("父", () -> showRelatedDialog("parent")));
        ruleRow.addView(inspectorButton("同", () -> showRelatedDialog("sibling")));
        ruleRow.addView(inspectorButton("子", () -> showRelatedDialog("children")));
        rootBox.addView(ruleRow);

        // 第 3 层：选择层（标签源码树；H/源按钮切换）
        if (showHtml) {
            ScrollView codeV = new ScrollView(this);
            codeV.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
            codeV.setBackgroundColor(color(R.color.bg));
            HorizontalScrollView codeH = new HorizontalScrollView(this);
            codeH.setLayoutParams(new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            codeH.setHorizontalScrollBarEnabled(true);
            TextView codeView = new TextView(this);
            String source = pickInfo.optString("html", "");
            if (source == null || source.isEmpty()) source = "（没有源码）";
            codeView.setText(highlightHtml(source));
            codeView.setTextSize(10);
            codeView.setTypeface(Typeface.MONOSPACE);
            codeView.setTextIsSelectable(true);
            codeView.setPadding(dp(8), dp(6), dp(8), dp(6));
            codeH.addView(codeView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            codeV.addView(codeH, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            rootBox.addView(codeV);
        } else {
            JSONObject treeObj = pickInfo.optJSONObject("tree");
            JSONArray treeItems = treeObj == null ? null : treeObj.optJSONArray("items");
            boolean treeTruncated = treeObj != null && treeObj.optBoolean("truncated", false);
            ScrollView treeV = new ScrollView(this);
            treeV.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
            treeV.setBackgroundColor(color(R.color.bg));
            HorizontalScrollView treeH = new HorizontalScrollView(this);
            treeH.setLayoutParams(new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            treeH.setHorizontalScrollBarEnabled(true);
            LinearLayout treeBox = new LinearLayout(this);
            treeBox.setOrientation(LinearLayout.VERTICAL);
            treeBox.setPadding(dp(2), dp(2), dp(2), dp(2));
            if (treeItems != null && treeItems.length() > 0) {
                renderTreeRange(treeBox, treeItems, 0, treeItems.length(), 0);
            }
            if (treeItems == null || treeItems.length() == 0) {
                TextView empty = new TextView(this);
                empty.setText("（没有标签）");
                empty.setTextSize(11); empty.setTextColor(color(R.color.sub));
                empty.setPadding(dp(8), dp(6), dp(8), dp(6));
                treeBox.addView(empty);
            }
            if (treeTruncated) {
                TextView note = new TextView(this);
                note.setText("…（标签树过大，已截断）");
                note.setTextSize(10); note.setTextColor(color(R.color.warn));
                note.setPadding(dp(8), dp(6), dp(8), dp(6));
                treeBox.addView(note);
            }
            treeH.addView(treeBox, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            treeV.addView(treeH, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            rootBox.addView(treeV);
        }

        // 第 4 层：结果层（默认只显示第一条，点击查看全部）
        LinearLayout resultRow = new LinearLayout(this);
        resultRow.setOrientation(LinearLayout.HORIZONTAL);
        resultRow.setGravity(Gravity.CENTER_VERTICAL);
        resultRow.setBackgroundColor(color(R.color.card));
        resultRow.setPadding(dp(8), dp(4), dp(8), dp(4));
        resultRow.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(48)));
        TextView firstResult = new TextView(this);
        String firstText = "（没有提取结果）";
        if (results != null && results.length() > 0) firstText = "1. " + results.optString(0, "");
        firstResult.setText(firstText);
        firstResult.setTextSize(11);
        firstResult.setTextColor(color(R.color.txt));
        firstResult.setSingleLine(true);
        firstResult.setEllipsize(TextUtils.TruncateAt.END);
        firstResult.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        resultRow.addView(firstResult);
        if (results != null && results.length() > 0) {
            TextView all = new TextView(this);
            all.setText("全部 ›");
            all.setTextSize(11); all.setTextColor(color(R.color.label));
            all.setPadding(dp(8), dp(4), dp(2), dp(4));
            all.setOnClickListener(v -> showAllResultsDialog());
            resultRow.addView(all);
        }
        resultRow.setOnClickListener(v -> showAllResultsDialog());
        rootBox.addView(resultRow);

        // 第 5 层：底部按钮
        LinearLayout foot = new LinearLayout(this);
        foot.setOrientation(LinearLayout.HORIZONTAL);
        foot.setBackgroundColor(color(R.color.footer));
        foot.setPadding(dp(8), dp(6), dp(8), dp(6));
        foot.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(48)));
        Button cancel = smallButton("取消");
        cancel.setOnClickListener(v -> cancelPick());
        Button ok = smallButton("确认");
        ok.setBackgroundResource(R.drawable.bg_panel_button_primary);
        ok.setOnClickListener(v -> confirmPick());
        foot.addView(cancel);
        if (isAdPick()) {
            Button pv = smallButton("预览");
            pv.setOnClickListener(v -> previewAdPick());
            foot.addView(pv);
        }
        foot.addView(ok);
        rootBox.addView(foot);

        panelContainer.addView(rootBox);
    }

    private void showAllResultsDialog() {
        if (pickInfo == null) return;
        JSONObject probe = pickInfo.optJSONObject("probe");
        final JSONArray fallback = probe == null ? null : probe.optJSONArray("results");
        final int fallbackTotal = probe == null ? 0 : probe.optInt("total", probe.optInt("count", 0));
        if (fallback == null || fallback.length() == 0) {
            toast("没有提取结果");
            return;
        }
        evalJsModule("pick", "window.__SY && window.__SY.allResults ? window.__SY.allResults() : '{}'", value -> {
            JSONArray results = fallback;
            int total = fallbackTotal;
            try {
                JSONObject o = new JSONObject(value);
                JSONArray a = o.optJSONArray("results");
                if (a != null && a.length() > 0) {
                    results = a;
                    total = o.optInt("total", total);
                }
            } catch (Exception ignored) {}
            showResultsListDialog(results, total);
        });
    }

    private void autoPickField(Field f) {
        if (!isPickKind(f.kind, f.key)) { editFieldDialog(f); return; }
        autoPick(f.key, f.kind, f.label);
    }

    private void autoPick(String key, String kind, String label) {
        if (currentUrl.isEmpty()) { toast("请先打开网页"); return; }
        pickPurpose = PickPurpose.RULE; pickReturnPanel = "edit";
        pendingKey = key; pendingKind = kind; pendingLabel = label; pendingExtraIndex = -1;
        picking = true; pickInfo = null;
        treeExpanded.clear(); inspectorFull = false;
        showWeb();
        bannerText.setText("正在为 " + label + " 自动找候选…");
        banner.setVisibility(View.VISIBLE);
        syncBridge();
        try {
            JSONObject p = new JSONObject();
            p.put("key", key); p.put("kind", kind); p.put("label", label); p.put("mode", mode); p.put("safePick", safePick);
            final String pj = p.toString();
            final String k = key, kd = kind;
            ensurePickAuto(() -> webView.evaluateJavascript(
                    "window.__SY && window.__SY.beginPick(" + JSONObject.quote(pj)
                            + ") && window.__SY.autoCandidates(" + JSONObject.quote(k)
                            + "," + JSONObject.quote(kd) + ")",
                    v -> ui.post(() -> handleAutoCandidates(decodeJsString(v), true))));
        } catch (Exception ignored) {}
    }

    private void showAutoCandidatesForCurrent() {
        if (pendingKey == null) { toast("没有当前字段"); return; }
        final String key = pendingKey;
        final String kind = pendingKind == null ? "" : pendingKind;
        ensurePickAuto(() -> evalJs("window.__SY && window.__SY.autoCandidates("
                + JSONObject.quote(key) + "," + JSONObject.quote(kind) + ")", value -> handleAutoCandidates(value, false)));
    }

    private void handleAutoCandidates(String value, boolean fromField) {
        JSONArray arr = null;
        String note = "没有找到自动候选，请手动点选";
        try {
            JSONObject o = new JSONObject(value);
            arr = o.optJSONArray("candidates");
            String n = o.optString("note", "");
            if (!n.isEmpty()) note = n;
        } catch (Exception ignored) {}
        if (arr == null || arr.length() == 0) {
            toast(note);
            if (fromField) cancelPick();
            return;
        }
        showAutoCandidatesList(arr);
    }

    private void showAutoCandidatesList(final JSONArray candidates) {
        ScrollView sv = new ScrollView(this);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(4), dp(4), dp(4), dp(4));
        final Dialog[] holder = new Dialog[1];
        for (int i = 0; i < candidates.length(); i++) {
            final int idx = i;
            JSONObject c = candidates.optJSONObject(i);
            if (c == null) continue;
            String rule = c.optString("rule", "");
            String reason = c.optString("reason", "");
            String first = c.optString("first", "");
            int count = c.optInt("count", 0);
            StringBuilder sb = new StringBuilder();
            sb.append(i + 1).append(". ").append(rule);
            if (!reason.isEmpty() || count > 0) {
                sb.append("\n").append(reason);
                if (count > 0) sb.append(" · 命中 ").append(count);
            }
            if (!first.isEmpty()) sb.append("\n").append(first);
            TextView row = new TextView(this);
            row.setText(sb.toString());
            row.setTextSize(11);
            row.setTextColor(color(R.color.txt));
            row.setTypeface(Typeface.MONOSPACE);
            row.setPadding(dp(8), dp(8), dp(8), dp(8));
            row.setLineSpacing(0, 1.2f);
            row.setBackgroundResource(R.drawable.bg_dbgstat);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.bottomMargin = dp(4);
            row.setLayoutParams(lp);
            row.setOnClickListener(v -> {
                if (holder[0] != null) holder[0].dismiss();
                applyAutoCandidate(idx);
            });
            box.addView(row);
        }
        sv.addView(box);
        holder[0] = showBottomSheet("自动候选（点选一项）", sv, 340);
    }

    private void applyAutoCandidate(int index) {
        if (pendingKey == null) { toast("没有当前字段"); return; }
        final String key = pendingKey;
        final String kind = pendingKind == null ? "" : pendingKind;
        ensurePickAuto(() -> evalJs("window.__SY && window.__SY.applyAutoCandidate("
                + JSONObject.quote(key) + "," + JSONObject.quote(kind) + "," + index + ")", value -> {
            try {
                JSONObject info = new JSONObject(value);
                if (!info.optBoolean("ok", false)) {
                    toast(info.optString("note", "候选应用失败"));
                    fetchPickInfo();
                    return;
                }
                pickInfo = info;
                treeExpanded.clear();
                treeExpanded.add(0);
                showInspector();
            } catch (Exception e) {
                fetchPickInfo();
            }
        }));
    }

    private Dialog showBottomSheet(String title, View content, int heightDp) {
        final Dialog dlg = new Dialog(this);
        dlg.requestWindowFeature(Window.FEATURE_NO_TITLE);
        dlg.setCanceledOnTouchOutside(true);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundResource(R.drawable.bg_bottom_sheet);
        root.setPadding(dp(10), dp(6), dp(10), dp(10));
        View handle = new View(this);
        handle.setBackgroundResource(R.drawable.bg_handle);
        LinearLayout.LayoutParams hlp = new LinearLayout.LayoutParams(dp(42), dp(4));
        hlp.gravity = Gravity.CENTER_HORIZONTAL;
        handle.setLayoutParams(hlp);
        root.addView(handle);
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setPadding(dp(4), dp(6), dp(4), dp(4));
        TextView titleView = new TextView(this);
        titleView.setText(title);
        titleView.setTextSize(14);
        titleView.setTextColor(color(R.color.white));
        titleView.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        head.addView(titleView);
        TextView close = new TextView(this);
        close.setText("关闭");
        close.setTextSize(12);
        close.setTextColor(color(R.color.label));
        close.setPadding(dp(8), dp(4), dp(4), dp(4));
        close.setOnClickListener(v -> dlg.dismiss());
        head.addView(close);
        root.addView(head);
        content.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(heightDp)));
        root.addView(content);
        dlg.setContentView(root);
        Window w = dlg.getWindow();
        if (w != null) {
            w.setBackgroundDrawable(new ColorDrawable(0x00000000));
            w.setGravity(Gravity.BOTTOM);
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.width = WindowManager.LayoutParams.MATCH_PARENT;
            lp.height = WindowManager.LayoutParams.WRAP_CONTENT;
            w.setAttributes(lp);
            w.setDimAmount(0.35f);
            w.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
        }
        dlg.show();
        return dlg;
    }

    private void showResultsListDialog(JSONArray results, int total) {
        final String[] items = new String[results == null ? 0 : results.length()];
        for (int i = 0; i < items.length; i++) {
            items[i] = (i + 1) + ". " + (results == null ? "" : results.optString(i, ""));
        }
        ArrayAdapter<String> adapter = new ArrayAdapter<String>(this, 0, items) {
            @Override public View getView(int position, View convertView, ViewGroup parent) {
                TextView tv;
                if (convertView instanceof TextView) {
                    tv = (TextView) convertView;
                } else {
                    tv = new TextView(MainActivity.this);
                    tv.setTextSize(11);
                    tv.setTextColor(color(R.color.txt));
                    tv.setPadding(dp(8), dp(6), dp(8), dp(6));
                    tv.setBackgroundColor(color(R.color.bg));
                }
                tv.setText(getItem(position));
                return tv;
            }
        };
        ListView listView = new ListView(this);
        listView.setAdapter(adapter);
        listView.setBackgroundColor(color(R.color.bg));
        listView.setDivider(null);
        listView.setDividerHeight(0);
        String title = "提取结果";
        if (total > 0) title += " · 共 " + total + " 条";
        if (total > items.length && items.length > 0) title += "（显示前 " + items.length + " 条）";
        showBottomSheet(title, listView, 340);
    }

    private void showRelatedDialog(final String relation) {
        if (!"inspector".equals(panel) || pickInfo == null) return;
        final String title = "parent".equals(relation) ? "选择父级标签"
                : "sibling".equals(relation) ? "选择同级标签" : "选择子级标签";
        evalJsModule("pick", "window.__SY && window.__SY.related ? window.__SY.related(" + JSONObject.quote(relation) + ") : '{}'", value -> {
            try {
                JSONObject o = new JSONObject(value);
                JSONArray items = o.optJSONArray("items");
                if (items == null || items.length() == 0) {
                    toast("没有可选的" + title.substring(2, 4) + "标签");
                    return;
                }
                showRelatedListDialog(title, items);
            } catch (Exception e) {
                toast("读取标签失败");
            }
        });
    }

    private void showRelatedListDialog(String title, JSONArray items) {
        final Dialog[] dlg = new Dialog[1];
        LinearLayout list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        list.setPadding(dp(4), dp(4), dp(4), dp(4));
        for (int i = 0; i < items.length(); i++) {
            final JSONObject it = items.optJSONObject(i);
            if (it == null) continue;
            final int index = it.optInt("i", i);
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.VERTICAL);
            row.setPadding(dp(10), dp(7), dp(10), dp(7));
            row.setClickable(true);
            TextView label = new TextView(this);
            label.setText(it.optString("label", ""));
            label.setTextSize(12); label.setTypeface(Typeface.MONOSPACE);
            label.setTextColor(color(R.color.label));
            label.setSingleLine(true); label.setEllipsize(TextUtils.TruncateAt.END);
            row.addView(label);
            String content = it.optString("content", "");
            if (!content.isEmpty()) {
                TextView tv = new TextView(this);
                tv.setText(content);
                tv.setTextSize(11); tv.setTextColor(color(R.color.sub));
                tv.setMaxLines(2); tv.setEllipsize(TextUtils.TruncateAt.END);
                row.addView(tv);
            }
            row.setOnClickListener(v -> {
                if (dlg[0] != null) dlg[0].dismiss();
                callJs("window.__SY && window.__SY.selectRelated(" + index + ")", MainActivity.this::fetchPickInfo);
            });
            list.addView(row);
            View line = new View(this);
            line.setBackgroundColor(color(R.color.line));
            line.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)));
            list.addView(line);
        }
        ScrollView scroll = new ScrollView(this);
        scroll.addView(list, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        dlg[0] = showBottomSheet(title, scroll, 360);
    }

    private String prettyHtml(String html) {
        if (html == null) return "";
        String s = html.replace("\r\n", "\n").replace("\r", "\n");
        try {
            java.util.regex.Pattern p = java.util.regex.Pattern.compile("<!--[\\s\\S]*?-->|<[^>]+>|[^<]+");
            java.util.regex.Matcher m = p.matcher(s);
            StringBuilder out = new StringBuilder();
            int depth = 0;
            while (m.find()) {
                String tok = m.group();
                if (tok.startsWith("<!--")) {
                    out.append(htmlIndent(depth)).append(tok.trim()).append('\n');
                } else if (tok.startsWith("</")) {
                    if (depth > 0) depth--;
                    out.append(htmlIndent(depth)).append(tok.trim()).append('\n');
                } else if (tok.startsWith("<")) {
                    String t = tok.trim();
                    out.append(htmlIndent(depth)).append(t).append('\n');
                    if (!t.endsWith("/>") && !isVoidTag(t)) depth++;
                } else {
                    String t = tok.trim().replaceAll("\\s+", " ");
                    if (!t.isEmpty()) out.append(htmlIndent(depth)).append(t).append('\n');
                }
            }
            String res = out.toString();
            if (res.length() > 30000) res = res.substring(0, 30000) + "\n…（源码过长，已截断显示）";
            return res;
        } catch (Exception e) {
            return html;
        }
    }

    private String htmlIndent(int n) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) sb.append("  ");
        return sb.toString();
    }

    private boolean isVoidTag(String tok) {
        String t = tok.toLowerCase(java.util.Locale.US);
        return t.startsWith("<img") || t.startsWith("<br") || t.startsWith("<hr")
                || t.startsWith("<input") || t.startsWith("<meta") || t.startsWith("<link")
                || t.startsWith("<source") || t.startsWith("<area") || t.startsWith("<base")
                || t.startsWith("<col") || t.startsWith("<embed") || t.startsWith("<param")
                || t.startsWith("<track") || t.startsWith("<wbr");
    }

    private void addFieldColor(SpannableStringBuilder sb, int start, int end, int color) {
        if (start < 0) start = 0;
        if (end > sb.length()) end = sb.length();
        if (end > start) sb.setSpan(new ForegroundColorSpan(color), start, end, android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }

    private int findTagEnd(String s, int from) {
        char q = 0;
        for (int i = from; i < s.length(); i++) {
            char c = s.charAt(i);
            if (q != 0) {
                if (c == q) q = 0;
            } else if (c == '"' || c == '\'') {
                q = c;
            } else if (c == '>') {
                return i;
            }
        }
        return -1;
    }

    private CharSequence highlightHtml(String html) {
        return colorHtml(prettyHtml(html));
    }

    private CharSequence highlightTag(String tag) {
        return colorHtml(tag == null ? "" : tag);
    }

    private CharSequence colorHtml(String s) {
        if (s == null) s = "";
        SpannableStringBuilder sb = new SpannableStringBuilder(s);
        if (s.isEmpty()) return sb;
        sb.setSpan(new ForegroundColorSpan(0xFFDDE3EA), 0, sb.length(), android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        int i = 0;
        while (i < s.length()) {
            int lt = s.indexOf('<', i);
            if (lt < 0) break;
            if (s.startsWith("<!--", lt)) {
                int end = s.indexOf("-->", lt + 4);
                if (end < 0) end = s.length() - 3;
                addFieldColor(sb, lt, end + 3, 0xFF7F8C8D);
                i = end + 3;
                continue;
            }
            int gt = findTagEnd(s, lt + 1);
            if (gt < 0) {
                addFieldColor(sb, lt, s.length(), 0xFF6F7A85);
                break;
            }
            addFieldColor(sb, lt, lt + 1, 0xFF6F7A85);
            int p = lt + 1;
            if (p < s.length() && s.charAt(p) == '/') {
                addFieldColor(sb, p, p + 1, 0xFF6F7A85);
                p++;
            }
            int nameStart = p;
            while (p < gt && !Character.isWhitespace(s.charAt(p)) && s.charAt(p) != '/' && s.charAt(p) != '>') p++;
            addFieldColor(sb, nameStart, p, 0xFF4FC3F7);
            while (p < gt) {
                char c = s.charAt(p);
                if (Character.isWhitespace(c)) { p++; continue; }
                if (c == '/') {
                    addFieldColor(sb, p, p + 1, 0xFF6F7A85);
                    p++;
                    continue;
                }
                int ns = p;
                while (p < gt && !Character.isWhitespace(s.charAt(p)) && s.charAt(p) != '=' && s.charAt(p) != '>') p++;
                addFieldColor(sb, ns, p, 0xFFB0BEC5);
                while (p < gt && Character.isWhitespace(s.charAt(p))) p++;
                if (p < gt && s.charAt(p) == '=') {
                    addFieldColor(sb, p, p + 1, 0xFF6F7A85);
                    p++;
                    while (p < gt && Character.isWhitespace(s.charAt(p))) p++;
                    if (p < gt) {
                        char q = s.charAt(p);
                        if (q == '"' || q == '\'') {
                            int vs = p;
                            p++;
                            while (p < gt && s.charAt(p) != q) p++;
                            if (p < gt) p++;
                            addFieldColor(sb, vs, p, 0xFFA5D6A7);
                        } else {
                            int vs = p;
                            while (p < gt && !Character.isWhitespace(s.charAt(p)) && s.charAt(p) != '>') p++;
                            addFieldColor(sb, vs, p, 0xFFA5D6A7);
                        }
                    }
                }
            }
            if (gt < s.length()) addFieldColor(sb, gt, gt + 1, 0xFF6F7A85);
            i = gt + 1;
        }
        return sb;
    }

    private void updateKitSelection(String sub, String sel, String attr) {
        try {
            JSONObject s = kit.optJSONObject("sel");
            if (s == null) { s = new JSONObject(); kit.put("sel", s); }
            JSONObject a = kit.optJSONObject("attr");
            if (a == null) { a = new JSONObject(); kit.put("attr", a); }
            if (sel == null) sel = "";
            s.put(sub, sel);
            if (attr != null && !attr.isEmpty()) a.put(sub, attr); else a.remove(sub);
        } catch (Exception ignored) {}
    }

    private void previewAdPick() {
        if (!adBlock) { toast("广告拦截已关闭，请先在设置打开广告拦截"); return; }
        if (currentUrl.isEmpty()) { toast("请先打开网页"); return; }
        if (adPreviewShown) { clearAdPreviewInWebView(); toast("已恢复预览"); return; }
        if (pickInfo == null) { toast("还没有选中元素"); return; }
        String rule = pickInfo.optString("rule", "");
        if (rule.startsWith("@css:")) rule = rule.substring(5);
        final String sel = rule.trim();
        if (sel.isEmpty()) { toast("没有可预览的选择器"); return; }
        try {
            webView.evaluateJavascript(AdBlockManager.buildPreviewJs(sel, effectiveAdKeep()), value -> {
                int n = 0;
                try { String s = decodeJsString(value); if (s != null && s.matches("\\d+")) n = Integer.parseInt(s); } catch (Exception ignored) {}
                if (n > 0) { adPreviewShown = true; toast("预览：命中 " + n + " 个元素，已红框高亮；点确认后隐藏"); }
                else toast("没有命中元素（或在白名单/正文保护范围内）");
            });
        } catch (Exception ignored) {}
    }

    private void clearAdPreviewInWebView() {
        adPreviewShown = false;
        if (webView == null) return;
        try { webView.evaluateJavascript(AdBlockManager.buildPreviewClearJs(), null); } catch (Exception ignored) {}
    }

    private void confirmPick() {
        if (pickInfo == null) { toast("还没有选中元素"); return; }
        final String key = pendingKey, kind = pendingKind;
        final int extraIndex = pendingExtraIndex;
        if (key == null) return;
        final String rule = pickInfo.optString("rule", "");
        if (rule == null || rule.isEmpty()) { toast("没有生成规则"); return; }
        if (isAdPick()) {
            clearAdPreviewInWebView();
            if (!adBlock) { adBlock = true; saveSettings(); }
            String ret = pickReturnPanel;
            addAdSelector(rule);
            clearPick(true);
            if ("settings".equals(ret)) returnToSettings(); else showWeb();
            return;
        }
        if (key.startsWith("kit.")) {
            final String sub = key.substring(4);
            evalJsModule("pick", "window.__SY && window.__SY.getKitSelection ? window.__SY.getKitSelection() : '{}'", value -> {
                final String[] chosenSel = {""};
                try {
                    JSONObject si = new JSONObject(value);
                    String sel = si.optString("sel", ""), attr = si.optString("attr", "");
                    chosenSel[0] = sel;
                    if (extraIndex >= 0) {
                        if (!updateKitExtraSelection(extraIndex, sel, attr)) { toast("保存选择失败"); return; }
                        generateKitRule();
                        return;
                    }
                    updateKitSelection(sub, sel, attr);
                } catch (Exception e) {
                    toast("保存选择失败");
                    return;
                }
                generateKitRule();
            });
            return;
        }
        final String doneLabel = pendingLabel == null ? key : pendingLabel;
        final String retPanel = pickReturnPanel;
        rules().put(key, rule);
        clearPick();
        saveState();
        if ("edit".equals(retPanel) && returnToEditView()) {
            updateEditFieldRow(key);
        } else {
            showEdit();
        }
        toast("已回填 " + doneLabel);
    }

    private TextView segButton(String text, boolean selected, Runnable action) {
        TextView t = new TextView(this);
        t.setText(text); t.setTextSize(12); t.setTextColor(color(R.color.white));
        t.setGravity(Gravity.CENTER);
        t.setPadding(dp(10), dp(6), dp(10), dp(6));
        t.setBackgroundResource(selected ? R.drawable.bg_panel_button_primary : R.drawable.bg_panel_button);
        t.setOnClickListener(v -> action.run());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.leftMargin = dp(4);
        t.setLayoutParams(lp);
        return t;
    }

    private void showDebug() {
        rememberEditScroll();
        panel = "debug";
        if (debugType == null) debugType = mode;
        clearPick();
        setSplitView(false, true);
        setNavSelected(navBox(navDebug));
        panelContainer.removeAllViews();
        debugLogView = null;
        debugLogScroll = null;
        debugStatusView = null;
        readStatusView = null;
        debugStartButton = null;
        debugStopButton = null;
        debugHealthButton = null;
        readConnectButton = null;
        LinearLayout rootBox = new LinearLayout(this);
        rootBox.setOrientation(LinearLayout.VERTICAL);
        rootBox.setLayoutParams(new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.HORIZONTAL);
        head.setGravity(Gravity.CENTER_VERTICAL);
        head.setBackgroundColor(color(R.color.title));
        head.setPadding(dp(10), 0, dp(8), 0);
        head.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42)));
        TextView title = new TextView(this);
        title.setText("调试 · 阅读 App");
        title.setTextSize(15); title.setTextColor(color(R.color.white));
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        TextView backWeb = headButton("‹ 网页");
        backWeb.setOnClickListener(v -> showWeb());
        head.addView(backWeb);
        head.addView(title);
        TextView home = headButton("⌂");
        home.setOnClickListener(v -> showHome());
        head.addView(home);
        rootBox.addView(head);
        rootBox.addView(buildDebugTabs());

        if ("read".equals(debugPane)) rootBox.addView(buildReadPane());
        else rootBox.addView(buildDebugPane());
        panelContainer.addView(rootBox);
        updateDebugUi();
    }

    private LinearLayout buildDebugTabs() {
        LinearLayout tabs = new LinearLayout(this);
        tabs.setOrientation(LinearLayout.HORIZONTAL);
        tabs.setBackgroundColor(color(R.color.bg));
        tabs.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42)));
        String[] panes = {"debug", "read"};
        for (final String paneName : panes) {
            LinearLayout col = new LinearLayout(this);
            col.setOrientation(LinearLayout.VERTICAL);
            col.setGravity(Gravity.CENTER);
            col.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.MATCH_PARENT, 1));
            TextView label = new TextView(this);
            label.setText("debug".equals(paneName) ? "调试" : "读取源");
            label.setTextSize(13);
            label.setGravity(Gravity.CENTER);
            boolean active = paneName.equals(debugPane);
            label.setTextColor(color(active ? R.color.white : R.color.sub));
            label.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
            View line = new View(this);
            line.setBackgroundColor(active ? color(R.color.label) : 0x00000000);
            line.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(2)));
            col.addView(label); col.addView(line);
            col.setOnClickListener(v -> { debugPane = paneName; showDebug(); });
            tabs.addView(col);
        }
        return tabs;
    }

    private LinearLayout statusBox(TextView tv) {
        LinearLayout wrap = new LinearLayout(this);
        wrap.setOrientation(LinearLayout.HORIZONTAL);
        wrap.setBackgroundResource(R.drawable.bg_dbgstat);
        View bar = new View(this);
        bar.setBackgroundColor(color(R.color.title));
        bar.setLayoutParams(new LinearLayout.LayoutParams(dp(3), ViewGroup.LayoutParams.MATCH_PARENT));
        wrap.addView(bar);
        tv.setPadding(dp(10), dp(8), dp(10), dp(8));
        tv.setLineSpacing(dp(2), 1f);
        tv.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        wrap.addView(tv);
        return wrap;
    }

    private LinearLayout debugRow(String label, View content) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(8), dp(3), dp(8), dp(3));
        TextView lb = new TextView(this);
        lb.setText(label); lb.setTextSize(12); lb.setTextColor(color(R.color.label));
        lb.setLayoutParams(new LinearLayout.LayoutParams(dp(70), ViewGroup.LayoutParams.WRAP_CONTENT));
        row.addView(lb);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.HORIZONTAL);
        box.setGravity(Gravity.CENTER_VERTICAL);
        box.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        if (content != null) box.addView(content);
        row.addView(box);
        return row;
    }

    private void addDebugRow(LinearLayout pane, String label, View content) {
        pane.addView(debugRow(label, content));
        View line = new View(this);
        line.setBackgroundColor(color(R.color.line));
        line.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(1)));
        pane.addView(line);
    }

    private String debugTypeName(String t) { return "book".equals(t) ? "书源" : "订阅源"; }
    private String debugBase() {
        try { return LegadoClient.baseUrl(host, port); }
        catch (Exception e) { return "http://" + host + ":" + port; }
    }

    private LinearLayout buildDebugPane() {
        LinearLayout pane = new LinearLayout(this);
        pane.setOrientation(LinearLayout.VERTICAL);
        pane.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));

        debugStatusView = new TextView(this);
        debugStatusView.setTextSize(11);
        debugStatusView.setTextColor(color(R.color.txt));
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        slp.setMargins(dp(10), dp(8), dp(10), dp(4));
        pane.addView(statusBox(debugStatusView), slp);

        EditText hEt = makeSmallEdit(host, "192.168.5.60", 0);
        hEt.setLayoutParams(new LinearLayout.LayoutParams(0, dp(40), 1));
        hEt.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) { host = s.toString().trim(); saveSettings(); debugTargetChanged(); }
        });
        addDebugRow(pane, "主机", hEt);

        EditText pEt = makeSmallEdit(port, "1122", 5);
        pEt.setLayoutParams(new LinearLayout.LayoutParams(dp(120), dp(40)));
        pEt.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) { port = s.toString().trim(); saveSettings(); debugTargetChanged(); }
        });
        addDebugRow(pane, "端口", pEt);

        EditText wEt = makeSmallEdit(wsPort, "1123（端口+1 自动）", 5);
        wEt.setLayoutParams(new LinearLayout.LayoutParams(dp(200), dp(40)));
        wEt.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) { wsPort = s.toString().trim(); saveSettings(); debugTargetChanged(); }
        });
        addDebugRow(pane, "调试口", wEt);

        LinearLayout typeBox = new LinearLayout(this);
        typeBox.setOrientation(LinearLayout.HORIZONTAL);
        typeBox.setGravity(Gravity.CENTER_VERTICAL);
        typeBox.addView(segButton("订阅源", "rss".equals(debugType), () -> { stopDebug(); debugType = "rss"; debugKey = ""; showDebug(); }));
        typeBox.addView(segButton("书源", "book".equals(debugType), () -> { stopDebug(); debugType = "book"; debugKey = ""; showDebug(); }));
        addDebugRow(pane, "类型", typeBox);

        EditText kEt = makeSmallEdit(debugKey, "书源填书名；订阅源填要调试的网址（默认源地址）", 0);
        kEt.setLayoutParams(new LinearLayout.LayoutParams(0, dp(40), 1));
        kEt.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) { debugKey = s.toString(); }
        });
        addDebugRow(pane, "关键词", kEt);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setPadding(dp(8), dp(6), dp(8), dp(2));
        Button bProbe = debugButton("连接测试", false);
        bProbe.setOnClickListener(v -> probeLegado(null));
        bar.addView(bProbe);
        Button bPush = debugButton("推送当前源", false);
        bPush.setOnClickListener(v -> pushCurrent());
        bar.addView(bPush);
        debugHealthButton = debugButton("体检", false);
        debugHealthButton.setOnClickListener(v -> runHealthCheck());
        bar.addView(debugHealthButton);
        debugStartButton = debugButton("开始调试", true);
        debugStartButton.setOnClickListener(v -> startDebug());
        bar.addView(debugStartButton);
        pane.addView(bar);

        debugStopButton = debugButton("停止", false);
        LinearLayout.LayoutParams stopLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(36));
        stopLp.setMargins(dp(10), dp(2), dp(10), dp(4));
        debugStopButton.setLayoutParams(stopLp);
        debugStopButton.setOnClickListener(v -> stopDebug());
        pane.addView(debugStopButton);

        debugLogScroll = new ScrollView(this);
        LinearLayout.LayoutParams logLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1);
        logLp.setMargins(dp(10), dp(4), dp(10), dp(8));
        debugLogScroll.setLayoutParams(logLp);
        debugLogScroll.setBackgroundResource(R.drawable.bg_dblog);
        debugLogView = new TextView(this);
        debugLogView.setText(debugLogText.toString());
        debugLogView.setTextSize(10); debugLogView.setTypeface(Typeface.MONOSPACE);
        debugLogView.setTextColor(0xFFCFD8DC);
        debugLogView.setBackgroundColor(0x00000000);
        debugLogView.setPadding(dp(8), dp(6), dp(8), dp(6));
        debugLogView.setTextIsSelectable(true);
        debugLogScroll.addView(debugLogView);
        pane.addView(debugLogScroll);
        debugLogScroll.post(() -> debugLogScroll.fullScroll(View.FOCUS_DOWN));
        return pane;
    }

    private EditText makeSmallEdit(String value, String hint, int maxLen) {
        EditText et = new EditText(this);
        et.setText(value); et.setHint(hint);
        et.setTextSize(11); et.setTextColor(color(R.color.txt)); et.setHintTextColor(0xFF78909C);
        et.setSingleLine(true); et.setBackgroundResource(R.drawable.bg_input);
        et.setPadding(dp(6), dp(4), dp(6), dp(4));
        if (maxLen > 0) et.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(maxLen)});
        return et;
    }
    private Button debugButton(String text, boolean primary) {
        Button b = new Button(this);
        b.setText(text); b.setTextSize(11); b.setTextColor(color(R.color.white)); b.setAllCaps(false);
        b.setBackgroundResource(primary ? R.drawable.bg_panel_button_primary : R.drawable.bg_panel_button);
        b.setPadding(dp(2), 0, dp(2), 0);
        b.setMinWidth(0); b.setMinHeight(0);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(36), 1);
        lp.leftMargin = dp(2); lp.rightMargin = dp(2);
        b.setLayoutParams(lp);
        return b;
    }

    private void appendDebug(String line) {
        if (line == null) return;
        String ts = android.text.format.DateFormat.format("HH:mm:ss", System.currentTimeMillis()).toString();
        debugLogText.append(ts).append(' ').append(line).append('\n');
        if (debugLogText.length() > 80000) {
            int cut = debugLogText.indexOf("\n", debugLogText.length() - 60000);
            if (cut > 0) debugLogText.delete(0, cut + 1);
        }
        if (debugLogView != null) {
            debugLogView.setText(debugLogText.toString());
            if (debugLogScroll != null) debugLogScroll.post(() -> debugLogScroll.fullScroll(View.FOCUS_DOWN));
        }
    }
    private void setDebugStatus(String s) {
        debugStatusText = s == null ? "" : s;
        updateDebugUi();
    }

    private void updateDebugUi() {
        if (debugStatusView != null) debugStatusView.setText(buildDebugStatusSpan());
        if (readStatusView != null) {
            if (legadoConnected) readStatusView.setText("已连接 " + debugBase() + " · 当前显示 " + debugTypeName(mgrType));
            else readStatusView.setText("尚未连接到阅读 App：点「连接阅读 App」自动探测，再点「读取全部」拉取源列表。");
        }
        if (debugStartButton != null) {
            debugStartButton.setText("调试中".equals(debugStatusText) ? "重新调试" : "开始调试");
        }
        if (debugStopButton != null) {
            boolean on = debugSession != null || healthRunning;
            debugStopButton.setEnabled(on);
            debugStopButton.setAlpha(on ? 1f : 0.55f);
        }
        if (debugHealthButton != null) {
            debugHealthButton.setEnabled(!healthRunning);
            debugHealthButton.setAlpha(healthRunning ? 0.55f : 1f);
            debugHealthButton.setText(healthRunning ? "体检中…" : "体检");
        }
        if (readConnectButton != null) readConnectButton.setText(legadoConnected ? "刷新列表" : "连接阅读 App");
    }

    private void appendVal(SpannableStringBuilder sb, String v, int c) {
        int start = sb.length();
        sb.append(v == null ? "" : v);
        sb.setSpan(new ForegroundColorSpan(c), start, sb.length(), android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    }

    private SpannableStringBuilder buildDebugStatusSpan() {
        SpannableStringBuilder sb = new SpannableStringBuilder();
        int orange = color(R.color.label);
        sb.append("源列表 "); appendVal(sb, debugBase(), orange);
        sb.append(" · 调试口 "); appendVal(sb, String.valueOf(wsPortNum()), orange);
        if (debugWsOpen != null) {
            sb.append(" ");
            appendVal(sb, debugWsOpen ? "可用" : "不可用", debugWsOpen ? color(R.color.ok) : color(R.color.warn));
        }
        sb.append(" · ");
        String st = debugStatusText.isEmpty() ? "未连接" : debugStatusText;
        appendVal(sb, st, ("已连接".equals(st) || "调试中".equals(st)) ? color(R.color.ok) : color(R.color.warn));
        sb.append("\nApp 内书源 ");
        if (debugBookCount < 0) appendVal(sb, "未读取", orange); else appendVal(sb, String.valueOf(debugBookCount), orange);
        sb.append(" · 订阅源 ");
        if (debugRssCount < 0) appendVal(sb, "未读取", orange); else appendVal(sb, String.valueOf(debugRssCount), orange);
        sb.append(" 条");
        return sb;
    }

    private void debugTargetChanged() {
        if (legadoConnected || debugBookCount != 0 || debugRssCount != 0 || debugWsOpen != null) {
            legadoConnected = false;
            debugBookCount = 0;
            debugRssCount = 0;
            debugWsOpen = null;
            if (!"调试中".equals(debugStatusText)) debugStatusText = "未连接";
            updateDebugUi();
        }
    }

    private String legadoBase() throws Exception { return LegadoClient.baseUrl(host, port); }
    private int wsPortNum() {
        try {
            if (wsPort != null && !wsPort.trim().isEmpty()) return Integer.parseInt(wsPort.trim());
            return Integer.parseInt(port.trim()) + 1;
        } catch (Exception e) { return 1123; }
    }
    private JSONObject buildSourceFor(String type) throws Exception {
        if ("book".equals(type)) return SourceJson.buildBook(bookRules, enabled, cookieJar);
        return SourceJson.buildRss(rssRules, enabled, singleUrl, cookieJar, enableJs, loadBase);
    }
    private String sourceUrlFor(String type) {
        String u = "book".equals(type) ? bookRules.get("bookSourceUrl") : rssRules.get("sourceUrl");
        return u == null ? "" : u.trim();
    }
    private String sourceNameFor(String type) {
        String n = "book".equals(type) ? bookRules.get("bookSourceName") : rssRules.get("sourceName");
        return n == null ? "" : n.trim();
    }
    private void probeLegado(final Runnable after) {
        if (legadoProbing) { toast("正在连接阅读 App，请稍候"); return; }
        legadoProbing = true;
        final String base;
        try { base = legadoBase(); } catch (Exception e) { legadoProbing = false; appendDebug("连接测试失败：" + e.getMessage()); return; }
        setDebugStatus("连接中…");
        final int ws = wsPortNum();
        new Thread(() -> {
            long t0 = System.currentTimeMillis();
            boolean portOpen = false, wsOpen = false;
            String err = "";
            String hostOnly = "";
            int httpPort = LegadoClient.DEFAULT_PORT;
            try {
                URL u = new URL(base);
                hostOnly = u.getHost();
                if (u.getPort() > 0) httpPort = u.getPort();
            } catch (Exception e) { err = "地址无效"; }
            if (!hostOnly.isEmpty()) {
                try {
                    Socket socket = new Socket();
                    socket.connect(new InetSocketAddress(hostOnly, httpPort), 1500);
                    portOpen = true;
                    socket.close();
                } catch (Exception e) {
                    err = "端口 " + httpPort + " 连接失败：" + (e.getMessage() == null ? "无法连接" : e.getMessage());
                }
                try {
                    Socket socket = new Socket();
                    socket.connect(new InetSocketAddress(hostOnly, ws), 600);
                    wsOpen = true;
                    socket.close();
                } catch (Exception ignored) {}
            }
            long ms = System.currentTimeMillis() - t0;
            final boolean success = portOpen;
            final boolean wsAvailable = wsOpen;
            final String failErr = err;
            final String hostFinal = hostOnly;
            final int portFinal = httpPort;
            ui.post(() -> {
                legadoProbing = false;
                if (success) {
                    legadoConnected = true;
                    debugRssCount = -1;
                    debugBookCount = -1;
                    debugWsOpen = wsAvailable;
                    setDebugStatus("已连接");
                    appendDebug("已连接 " + base + "（仅测试端口，未读取源数据，" + ms + "ms）");
                    appendDebug("调试口 " + ws + "：" + (wsAvailable ? "有服务在监听" : "没有服务在监听（WebSocket 调试通道连不上）"));
                    if (after != null) after.run();
                } else {
                    legadoConnected = false;
                    debugRssCount = 0;
                    debugBookCount = 0;
                    debugWsOpen = null;
                    setDebugStatus("连接失败");
                    appendDebug("连接失败：" + (failErr == null || failErr.trim().isEmpty() ? "无法连接 " + hostFinal + ":" + portFinal : failErr));
                }
            });
        }).start();
    }

    private void pushCurrent() {
        if (debugType == null) debugType = mode;
        if (!legadoConnected) {
            probeLegado(() -> { if (legadoConnected) pushCurrent(); });
            return;
        }
        final String type = debugType;
        final String base;
        final JSONObject src;
        try {
            base = legadoBase();
            src = buildSourceFor(type);
        } catch (Exception e) { appendDebug("推送失败：" + e.getMessage()); return; }
        String u = sourceUrlFor(type);
        if (u.isEmpty()) { appendDebug("推送失败：源 URL 为空，请先在「编辑」里填写源 URL"); return; }
        new Thread(() -> {
            LegadoClient.HttpResult r = LegadoClient.pushSource(base, type, src, 12000);
            ui.post(() -> {
                if (r.ok) {
                    appendDebug("已写入阅读（" + r.endpoint + "）");
                    appendDebug("源名称：" + sourceNameFor(type) + " · 源 URL：" + u);
                } else {
                    appendDebug("推送失败：" + r.error);
                }
            });
        }).start();
    }

    private void startDebug() {
        if (healthRunning) {
            toast("体检进行中，请等待或点「停止」");
            appendDebug("体检进行中，未开始调试");
            return;
        }
        stopDebug();
        if (debugType == null) debugType = mode;
        final String type = debugType;
        final int ws = wsPortNum();
        String hostOnly = host == null ? "" : host.trim();
        try { hostOnly = new URL(legadoBase()).getHost(); } catch (Exception ignored) {}
        appendDebug("开始调试" + debugTypeName(type) + " → ws://" + hostOnly + ":" + ws);
        appendDebug("跳过 HTTP 连接测试，直接用 App 原生连接调试通道…");
        final String tag = sourceUrlFor(type);
        if (tag.isEmpty()) {
            appendDebug("缺少源 URL：调试通道按源地址在 App 里找源，请先在「编辑」里生成源 URL");
            return;
        }
        String key = debugKey == null ? "" : debugKey.trim();
        if (key.isEmpty() && "rss".equals(type)) key = tag;
        if (key.isEmpty()) {
            appendDebug("缺少调试关键词：书源调试请填书名");
            return;
        }
        final String finalKey = key;
        final String path = LegadoWs.pathsFor(type)[0];
        setDebugStatus("连接中…");
        try {
            debugSession = LegadoWs.start(host, ws, path, finalKey, tag, new LegadoWs.Listener() {
                @Override public void onLine(String line) {
                    ui.post(() -> appendDebug(line));
                }
                @Override public void onStatus(String status, String error) {
                    ui.post(() -> {
                        if ("open".equals(status)) {
                            setDebugStatus("调试中");
                            appendDebug("调试通道已连接 " + path);
                        } else if ("error".equals(status)) {
                            setDebugStatus("连接失败");
                            appendDebug("调试失败：" + error);
                        } else if ("closed".equals(status)) {
                            setDebugStatus("调试已结束");
                            appendDebug("调试通道已关闭");
                        }
                    });
                }
            });
            updateDebugUi();
        } catch (Exception e) {
            debugSession = null;
            setDebugStatus("连接失败");
            appendDebug("调试失败：" + e.getMessage());
        }
    }

    private void stopDebug() {
        if (healthRunning) cancelHealth("用户停止");
        if (debugSession != null) {
            try { debugSession.stop(); } catch (Exception ignored) {}
            debugSession = null;
            setDebugStatus("调试已结束");
            appendDebug("调试已停止");
        } else {
            updateDebugUi();
        }
    }

    // ---------------------------------------------------------------------
    // 一键全链路体检：字段 / 生成 JSON / 可达性 / 阅读调试日志
    // ---------------------------------------------------------------------

    private void runHealthCheck() {
        if (healthRunning) { toast("体检进行中…"); return; }
        if (debugSession != null) {
            appendDebug("体检前请先停止正在进行的调试");
            toast("请先停止调试");
            return;
        }
        if (debugType == null) debugType = mode;
        final String type = debugType;
        final int gen = ++healthGen;
        healthRunning = true;
        healthStartedAt = System.currentTimeMillis();
        healthLastLogAt = healthStartedAt;
        healthChainStartedAt = 0L;
        healthSession = null;
        healthParser = null;
        healthOkCount = healthWarnCount = healthFailCount = 0;
        updateDebugUi();

        final String sourceUrl = sourceUrlFor(type);
        final String sourceName = sourceNameFor(type);
        final Map<String, String> flat = new LinkedHashMap<>("book".equals(type) ? bookRules : rssRules);
        final String headerRaw = flat.get("header");
        final String keyword = healthKeyword(type, flat);
        JSONObject built = null;
        String buildError = null;
        try {
            built = buildSourceFor(type);
        } catch (Exception e) {
            buildError = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
        }
        final JSONObject builtFinal = built;
        final String buildErrorFinal = buildError;
        final String builtName = builtFinal == null ? sourceName
                : SourceJson.nameOf(builtFinal, "book".equals(type));
        final String reachUrl = SourceHealth.reachabilityUrl(type, flat, builtFinal, keyword);
        String baseTmp;
        try { baseTmp = legadoBase(); } catch (Exception e) { baseTmp = null; }
        final String base = baseTmp;
        final boolean legadoConnectedNow = legadoConnected;

        appendDebug("══════ 一键全链路体检 · " + debugTypeName(type) + " ══════");
        appendDebug("源名称：" + (builtName.isEmpty() ? "(未填写)" : builtName)
                + " · 源 URL：" + (sourceUrl.isEmpty() ? "(未填写)" : sourceUrl));

        new Thread(() -> {
            List<SourceHealth.Item> pre = new ArrayList<>();
            pre.addAll(SourceHealth.checkFields(type, flat));
            if (buildErrorFinal != null) {
                pre.add(new SourceHealth.Item(SourceHealth.Level.FAIL,
                        "生成 JSON：构建失败：" + healthError(buildErrorFinal)));
            } else {
                pre.addAll(SourceHealth.checkBuilt(type, builtFinal));
            }
            pre.add(checkReachability(reachUrl, headerRaw));

            boolean canChain = false;
            String skipReason = null;
            SourceHealth.Item legadoItem = null;
            String savedName = "";
            if (!legadoConnectedNow) {
                legadoItem = new SourceHealth.Item(SourceHealth.Level.WARN,
                        "链路体检：阅读 App 未连接，跳过（先点「连接测试」后再体检）");
            } else if (base == null) {
                legadoItem = new SourceHealth.Item(SourceHealth.Level.WARN,
                        "链路体检：阅读服务地址无效，跳过");
            } else {
                String path = "book".equals(type) ? "/getBookSources" : "/getRssSources";
                long t0 = System.currentTimeMillis();
                LegadoClient.HttpResult r = LegadoClient.get(base, path, 15000);
                long ms = System.currentTimeMillis() - t0;
                if (!r.ok) {
                    String err = healthBlank(r.error) ? "HTTP " + r.status : r.error;
                    legadoItem = new SourceHealth.Item(SourceHealth.Level.WARN,
                            "链路体检：读取阅读源列表失败（" + ms + "ms）：" + err);
                } else {
                    JSONObject saved = SourceHealth.findSourceByUrl(r.body, type, sourceUrl);
                    if (saved == null) {
                        legadoItem = new SourceHealth.Item(SourceHealth.Level.WARN,
                                "链路体检：阅读里没有该源，需先推送当前源到阅读后才能做链路体检（未自动推送）");
                    } else {
                        savedName = SourceJson.nameOf(saved, "book".equals(type));
                        boolean enabledFlag = saved.optBoolean("enabled", true);
                        if (enabledFlag) {
                            legadoItem = new SourceHealth.Item(SourceHealth.Level.OK,
                                    "链路体检：阅读中已存在该源（读取列表 " + ms + "ms）");
                        } else {
                            legadoItem = new SourceHealth.Item(SourceHealth.Level.WARN,
                                    "链路体检：阅读中已存在该源，但当前处于禁用状态（读取列表 " + ms + "ms）");
                        }
                        canChain = true;
                        if (healthBlank(keyword)) {
                            canChain = false;
                            skipReason = "书源链路体检需要关键词：请在「关键词」填书名后再体检";
                        }
                    }
                }
            }
            final boolean chain = canChain;
            final String skipReasonF = skipReason;
            final SourceHealth.Item legadoFinal = legadoItem;
            final String savedNameF = savedName;
            final String baseF = base;
            ui.post(() -> {
                if (gen != healthGen || !healthRunning) return;
                for (SourceHealth.Item it : pre) appendHealthItem(it);
                if (legadoFinal != null) appendHealthItem(legadoFinal);
                if (chain && !healthBlank(savedNameF) && !savedNameF.equals(builtName)) {
                    appendHealthItem(new SourceHealth.Item(SourceHealth.Level.WARN,
                            "注意：阅读中该 URL 的源名是「" + savedNameF + "」，当前编辑为「"
                                    + builtName + "」；链路体检使用阅读中已保存的版本"));
                }
                if (!chain) {
                    if (!healthBlank(skipReasonF)) {
                        appendHealthItem(new SourceHealth.Item(SourceHealth.Level.WARN, skipReasonF));
                    }
                    finishHealth(gen);
                    return;
                }
                startHealthChain(gen, type, baseF, keyword, sourceUrl);
            });
        }, "source-health").start();
    }

    private SourceHealth.Item checkReachability(String url, String headerRaw) {
        if (healthBlank(url)) {
            return new SourceHealth.Item(SourceHealth.Level.FAIL,
                    "源 URL 可达性：源 URL 为空，无法检查");
        }
        long t0 = System.currentTimeMillis();
        try {
            FetchResult fr = fetchHtml(url, headerRaw);
            long ms = System.currentTimeMillis() - t0;
            String title = SourceHealth.extractTitle(fr.html);
            String titlePart = title.isEmpty() ? "未取到页面标题" : "标题「" + title + "」";
            String size = formatBytes(fr.bytes);
            String finalPart = (fr.finalUrl != null && !fr.finalUrl.equals(url))
                    ? " · 最终地址 " + fr.finalUrl : "";
            if (fr.status >= 200 && fr.status < 400) {
                if (fr.bytes == 0) {
                    return new SourceHealth.Item(SourceHealth.Level.WARN,
                            "源 URL 可达：HTTP " + fr.status + " · " + ms + "ms · 0 B · "
                                    + titlePart + finalPart);
                }
                return new SourceHealth.Item(SourceHealth.Level.OK,
                        "源 URL 可达：HTTP " + fr.status + " · " + ms + "ms · " + size
                                + " · " + titlePart + finalPart);
            }
            return new SourceHealth.Item(SourceHealth.Level.FAIL,
                    "源 URL 不可达：HTTP " + fr.status + " · " + ms + "ms · " + size
                            + " · " + titlePart + finalPart);
        } catch (Exception e) {
            long ms = System.currentTimeMillis() - t0;
            return new SourceHealth.Item(SourceHealth.Level.FAIL,
                    "源 URL 抓取失败（" + ms + "ms）：" + healthError(e));
        }
    }

    private String healthKeyword(String type, Map<String, String> flat) {
        String k = debugKey == null ? "" : debugKey.trim();
        if (!k.isEmpty()) return k;
        if ("book".equals(type)) {
            String ck = flat == null ? null : flat.get("ruleSearch.checkKeyWord");
            return ck == null ? "" : ck.trim();
        }
        return sourceUrlFor(type);
    }

    private void appendHealthItem(SourceHealth.Item item) {
        if (item == null) return;
        String prefix;
        if (item.level == SourceHealth.Level.OK) {
            healthOkCount++;
            prefix = "✅ ";
        } else if (item.level == SourceHealth.Level.WARN) {
            healthWarnCount++;
            prefix = "⚠ ";
        } else {
            healthFailCount++;
            prefix = "❌ ";
        }
        appendDebug(prefix + item.text);
    }

    private void startHealthChain(final int gen, final String type, String base,
                                  final String keyword, final String tag) {
        if (gen != healthGen || !healthRunning) return;
        if (base == null) { finishHealthChain(gen, "阅读服务地址无效"); return; }
        final int ws = wsPortNum();
        String hostOnly = host == null ? "" : host.trim();
        try { hostOnly = new URL(base).getHost(); } catch (Exception ignored) {}
        final String path = LegadoWs.pathsFor(type)[0];
        healthParser = new SourceHealth.LogParser(type);
        healthChainStartedAt = System.currentTimeMillis();
        healthLastLogAt = healthChainStartedAt;
        appendDebug("开始链路体检：ws://" + hostOnly + ":" + ws + path
                + " · 关键词「" + keyword + "」");
        try {
            healthSession = LegadoWs.start(host, ws, path, keyword, tag, new LegadoWs.Listener() {
                @Override public void onLine(String line) {
                    if (gen != healthGen) return;
                    SourceHealth.LogParser p = healthParser;
                    if (p != null) p.accept(line);
                    healthLastLogAt = System.currentTimeMillis();
                }
                @Override public void onStatus(String status, String error) {
                    if (gen != healthGen) return;
                    if ("open".equals(status)) {
                        healthLastLogAt = System.currentTimeMillis();
                        ui.post(() -> {
                            if (gen == healthGen && healthRunning) {
                                appendDebug("调试通道已连接 " + path);
                            }
                        });
                    } else if ("error".equals(status)) {
                        ui.post(() -> {
                            if (gen == healthGen && healthRunning) {
                                finishHealthChain(gen, "调试通道失败："
                                        + (error == null ? "" : error));
                            }
                        });
                    } else if ("closed".equals(status)) {
                        ui.post(() -> {
                            if (gen == healthGen && healthRunning) {
                                finishHealthChain(gen, "调试通道已关闭");
                            }
                        });
                    }
                }
            });
            scheduleHealthWatchdog();
            updateDebugUi();
        } catch (Exception e) {
            finishHealthChain(gen, "无法启动调试通道：" + healthError(e));
        }
    }

    private void scheduleHealthWatchdog() {
        ui.removeCallbacks(healthWatchdog);
        ui.postDelayed(healthWatchdog, 1000);
    }

    private void watchHealth() {
        if (!healthRunning) return;
        long now = System.currentTimeMillis();
        if (now - healthLastLogAt >= HEALTH_IDLE_TIMEOUT_MS) {
            finishHealthChain(healthGen, "空闲超时（" + (HEALTH_IDLE_TIMEOUT_MS / 1000)
                    + " 秒无新日志）");
            return;
        }
        if (now - healthStartedAt >= HEALTH_TOTAL_TIMEOUT_MS) {
            finishHealthChain(healthGen, "总超时（" + (HEALTH_TOTAL_TIMEOUT_MS / 1000)
                    + " 秒）");
            return;
        }
        ui.postDelayed(healthWatchdog, 1000);
    }

    private void finishHealthChain(int gen, String endReason) {
        if (gen != healthGen || !healthRunning) return;
        SourceHealth.LogParser parser = healthParser;
        if (parser != null) {
            List<SourceHealth.Item> items = parser.result(endReason);
            for (SourceHealth.Item it : items) appendHealthItem(it);
            SourceHealth.Item last = items.isEmpty() ? null : items.get(items.size() - 1);
            if (last == null || last.level != SourceHealth.Level.OK) {
                List<String> keys = parser.keyLogLines();
                if (!keys.isEmpty()) {
                    appendDebug("  关键日志摘要（共收到 " + parser.getLogCount() + " 行）：");
                    for (String k : keys) appendDebug("    " + k);
                }
            }
            long chainMs = healthChainStartedAt > 0
                    ? System.currentTimeMillis() - healthChainStartedAt : 0;
            appendDebug("链路体检结束：" + endReason
                    + (chainMs > 0 ? " · 耗时 " + formatMs(chainMs) : ""));
        } else {
            appendDebug("链路体检结束：" + endReason);
        }
        finishHealth(gen);
    }

    private void finishHealth(int gen) {
        if (gen != healthGen || !healthRunning) return;
        long ms = System.currentTimeMillis() - healthStartedAt;
        appendDebug("── 体检结束 · 耗时 " + formatMs(ms)
                + " · ✅ " + healthOkCount + " / ⚠ " + healthWarnCount
                + " / ❌ " + healthFailCount + " ──");
        healthRunning = false;
        healthGen++;
        ui.removeCallbacks(healthWatchdog);
        LegadoWs.Session s = healthSession;
        healthSession = null;
        if (s != null) {
            try { s.stop(); } catch (Exception ignored) {}
        }
        healthParser = null;
        updateDebugUi();
    }

    private void cancelHealth(String reason) {
        if (!healthRunning) return;
        healthGen++;
        healthRunning = false;
        ui.removeCallbacks(healthWatchdog);
        LegadoWs.Session s = healthSession;
        healthSession = null;
        if (s != null) {
            try { s.stop(); } catch (Exception ignored) {}
        }
        healthParser = null;
        appendDebug("⚠ 体检已停止：" + (reason == null ? "" : reason));
        updateDebugUi();
    }

    private static boolean healthBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private static String healthError(Throwable e) {
        if (e == null) return "未知错误";
        String msg = e.getMessage();
        if (msg == null || msg.trim().isEmpty()) return e.getClass().getSimpleName();
        return healthError(msg);
    }

    private static String healthError(String msg) {
        if (msg == null) return "未知错误";
        String s = msg.replace('\r', ' ').replace('\n', ' ').trim();
        if (s.isEmpty()) return "未知错误";
        return s.length() > 160 ? s.substring(0, 160) : s;
    }

    private static String formatBytes(int bytes) {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) {
            return String.format(java.util.Locale.US, "%.1f KB", bytes / 1024.0);
        }
        return String.format(java.util.Locale.US, "%.2f MB", bytes / 1024.0 / 1024.0);
    }

    private static String formatMs(long ms) {
        if (ms < 1000) return ms + "ms";
        return String.format(java.util.Locale.US, "%.1fs", ms / 1000.0);
    }

    private LinearLayout buildReadPane() {
        LinearLayout pane = new LinearLayout(this);
        pane.setOrientation(LinearLayout.VERTICAL);
        pane.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));

        readStatusView = new TextView(this);
        readStatusView.setTextSize(11);
        readStatusView.setTextColor(color(R.color.txt));
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        slp.setMargins(dp(10), dp(8), dp(10), dp(4));
        pane.addView(statusBox(readStatusView), slp);

        LinearLayout typeBox = new LinearLayout(this);
        typeBox.setOrientation(LinearLayout.HORIZONTAL);
        typeBox.setGravity(Gravity.CENTER_VERTICAL);
        typeBox.addView(segButton("订阅源", "rss".equals(mgrType), () -> { mgrType = "rss"; mgrSources.clear(); mgrSearch = ""; mgrLoading = false; showDebug(); }));
        typeBox.addView(segButton("书源", "book".equals(mgrType), () -> { mgrType = "book"; mgrSources.clear(); mgrSearch = ""; mgrLoading = false; showDebug(); }));
        addDebugRow(pane, "类型", typeBox);

        EditText search = makeSmallEdit(mgrSearch, "按名称 / 地址过滤", 0);
        search.setLayoutParams(new LinearLayout.LayoutParams(0, dp(40), 1));
        search.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            public void onTextChanged(CharSequence s, int a, int b, int c) {}
            public void afterTextChanged(Editable s) {
                mgrSearch = s.toString();
                if (mgrListBox != null) { mgrListBox.removeAllViews(); renderMgrList(mgrListBox); }
            }
        });
        addDebugRow(pane, "搜索", search);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setPadding(dp(8), dp(6), dp(8), dp(2));
        readConnectButton = debugButton(legadoConnected ? "刷新列表" : "连接阅读 App", false);
        readConnectButton.setOnClickListener(v -> readConnect());
        bar.addView(readConnectButton);
        Button load = debugButton("读取全部", false);
        load.setOnClickListener(v -> loadMgrSources());
        bar.addView(load);
        pane.addView(bar);

        ScrollView scroll = new ScrollView(this);
        LinearLayout.LayoutParams scrollLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1);
        scrollLp.setMargins(dp(10), dp(4), dp(10), dp(8));
        scroll.setLayoutParams(scrollLp);
        scroll.setBackgroundResource(R.drawable.bg_dblog);
        LinearLayout listBox = new LinearLayout(this);
        listBox.setOrientation(LinearLayout.VERTICAL);
        listBox.setPadding(dp(2), dp(2), dp(2), dp(2));
        mgrListBox = listBox;
        renderMgrList(listBox);
        scroll.addView(listBox);
        pane.addView(scroll);
        return pane;
    }

    private void readConnect() {
        if (!legadoConnected) {
            probeLegado(null);
        } else {
            loadMgrSources();
        }
    }

    private void renderMgrList(LinearLayout listBox) {
        if (mgrLoading) {
            TextView t = new TextView(this);
            t.setText("读取中…");
            t.setTextSize(11); t.setTextColor(color(R.color.sub));
            t.setPadding(dp(10), dp(12), dp(10), dp(12));
            listBox.addView(t);
            return;
        }
        if (mgrSources.isEmpty()) {
            TextView t = new TextView(this);
            if (!legadoConnected) {
                t.setText("先点「连接阅读 App」探测阅读服务，再点「读取全部」拉取" + debugTypeName(mgrType) + "。");
            } else {
                t.setText("点「读取全部」拉取" + debugTypeName(mgrType) + "（已连接）。");
            }
            t.setTextSize(11); t.setTextColor(color(R.color.sub));
            t.setPadding(dp(10), dp(12), dp(10), dp(12));
            listBox.addView(t);
            return;
        }
        String q = mgrSearch == null ? "" : mgrSearch.trim().toLowerCase();
        int shown = 0;
        for (JSONObject o : mgrSources) {
            boolean book = "book".equals(mgrType);
            String name = SourceJson.nameOf(o, book);
            String url = SourceJson.urlOf(o, book);
            if (q != null && !q.isEmpty() && !(name + " " + url).toLowerCase().contains(q)) continue;
            shown++;
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.VERTICAL);
            row.setPadding(dp(8), dp(6), dp(8), dp(6));
            TextView nm = new TextView(this);
            String group = o.optString(book ? "bookSourceGroup" : "sourceGroup", "");
            nm.setText((name.isEmpty() ? "(无名)" : name) + (group.isEmpty() ? "" : "  " + group));
            nm.setTextSize(12); nm.setTextColor(color(R.color.txt)); nm.setSingleLine(true); nm.setEllipsize(TextUtils.TruncateAt.END);
            row.addView(nm);
            TextView ur = new TextView(this);
            ur.setText(url); ur.setTextSize(10); ur.setTypeface(Typeface.MONOSPACE);
            ur.setTextColor(color(R.color.sub)); ur.setSingleLine(true); ur.setEllipsize(TextUtils.TruncateAt.END);
            row.addView(ur);
            LinearLayout btns = new LinearLayout(this);
            btns.setOrientation(LinearLayout.HORIZONTAL);
            TextView imp = new TextView(this);
            imp.setText("导入"); imp.setTextSize(11); imp.setTextColor(color(R.color.accent));
            imp.setPadding(dp(2), dp(5), dp(12), dp(3));
            imp.setOnClickListener(v -> importSource(o.toString()));
            btns.addView(imp);
            TextView del = new TextView(this);
            del.setText("删除"); del.setTextSize(11); del.setTextColor(color(R.color.warn));
            del.setPadding(dp(2), dp(5), dp(12), dp(3));
            del.setOnClickListener(v -> confirmDelete(o));
            btns.addView(del);
            row.addView(btns);
            row.setOnClickListener(v -> importSource(o.toString()));
            listBox.addView(row);
            View line = new View(this);
            line.setBackgroundColor(color(R.color.line));
            line.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 1));
            listBox.addView(line);
        }
        if (shown == 0) {
            TextView t = new TextView(this);
            t.setText("没有匹配「" + mgrSearch + "」的源");
            t.setTextSize(11); t.setTextColor(color(R.color.sub));
            t.setPadding(dp(10), dp(12), dp(10), dp(12));
            listBox.addView(t);
        }
    }

    private void loadMgrSources() {
        if (!legadoConnected) {
            probeLegado(() -> { if (legadoConnected) loadMgrSources(); });
            return;
        }
        if (mgrLoading) return;
        final String type = mgrType;
        final String base;
        try { base = legadoBase(); } catch (Exception e) { toast(e.getMessage()); return; }
        mgrLoading = true;
        if (mgrListBox != null) { mgrListBox.removeAllViews(); renderMgrList(mgrListBox); }
        new Thread(() -> {
            List<JSONObject> list = LegadoClient.listSources(base, type, 12000);
            ui.post(() -> {
                mgrLoading = false;
                mgrSources.clear(); mgrSources.addAll(list);
                if ("book".equals(type)) debugBookCount = list.size();
                else debugRssCount = list.size();
                showDebug();
                toast(list.isEmpty() ? "没有读到源，或连接失败" : "已读取 " + list.size() + " 条");
            });
        }).start();
    }

    private void confirmDelete(final JSONObject o) {
        new AlertDialog.Builder(this).setTitle("删除阅读里的源？")
            .setMessage("只会删除阅读 App 里的这一条，不会删除当前编辑内容。")
            .setPositiveButton("删除", (d, w) -> {
                final String type = mgrType, base;
                try { base = legadoBase(); } catch (Exception e) { toast(e.getMessage()); return; }
                new Thread(() -> {
                    LegadoClient.HttpResult r = LegadoClient.deleteSource(base, type, o, 12000);
                    ui.post(() -> {
                        if (r.ok) {
                            toast("已删除");
                            appendDebug("已删除：" + SourceJson.nameOf(o, "book".equals(type)));
                            mgrSources.remove(o);
                            showDebug();
                        } else {
                            toast("删除失败：" + r.error);
                        }
                    });
                }).start();
            }).setNegativeButton("取消", null).show();
    }

    @Override public void onBackPressed() {
        if (startupFailed) { finish(); return; }
        if (picking) { cancelPick(); return; }
        if ("web".equals(panel)) {
            if ((webView != null && webView.canGoBack()) || tabIndex > 0) {
                goPreviousPage(false);
                return;
            }
            showHome();
            return;
        }
        if (!"home".equals(panel)) { showHome(); return; }
        super.onBackPressed();
    }
    @Override protected void onResume() {
        super.onResume();
        activityResumed = true;
        syncWebFreezeState();
    }
    @Override protected void onPause() {
        activityResumed = false;
        syncWebFreezeState();
        if (!startupFailed && prefs != null) { saveState(); saveSettings(); }
        super.onPause();
    }
}
