package cn.shiyuan;

import org.json.JSONArray;
import org.json.JSONObject;

import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 「一键全链路体检」的纯检查逻辑：字段完整性、生成 JSON 校验、可达性结果标题提取、
 * 以及阅读调试日志的保守解析。
 *
 * <p>本类不发起网络请求、不读写源，也不依赖 Android 界面，便于单独维护。</p>
 */
public final class SourceHealth {

    public enum Level { OK, WARN, FAIL }

    public static final class Item {
        public final Level level;
        public final String text;

        public Item(Level level, String text) {
            this.level = level;
            this.text = text == null ? "" : text;
        }
    }

    /** 订阅源必需字段（与编辑页的字段名一致）。 */
    private static final String[] RSS_REQUIRED = {
            "sourceUrl", "ruleArticles", "ruleTitle", "ruleLink", "ruleContent"
    };

    /** 书源必需字段（与编辑页的扁平字段名一致）。 */
    private static final String[] BOOK_REQUIRED = {
            "bookSourceUrl", "searchUrl",
            "ruleSearch.bookList", "ruleSearch.name", "ruleSearch.bookUrl",
            "ruleBookInfo.name",
            "ruleToc.chapterList", "ruleToc.chapterName", "ruleToc.chapterUrl",
            "ruleContent.content"
    };

    private static final Pattern TITLE_PATTERN =
            Pattern.compile("(?is)<title[^>]*>(.*?)</title>");
    private static final Pattern TIMESTAMP_PATTERN =
            Pattern.compile("^\\s*\\[\\d+:\\d{2}\\.\\d{3}\\]\\s?");
    private static final Pattern EXCEPTION_PATTERN =
            Pattern.compile("^[A-Za-z_$][\\w.$]*(?:Exception|Error|Throwable)(?::.*)?$");

    private SourceHealth() {
    }

    private static boolean isBook(String type) {
        return "book".equals(type);
    }

    private static boolean blank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private static String fieldLabel(String key) {
        if ("sourceUrl".equals(key)) return "源 URL";
        if ("ruleArticles".equals(key)) return "列表规则";
        if ("ruleTitle".equals(key)) return "标题规则";
        if ("ruleLink".equals(key)) return "链接规则";
        if ("ruleContent".equals(key)) return "内容规则";
        if ("bookSourceUrl".equals(key)) return "源 URL";
        if ("searchUrl".equals(key)) return "搜索地址";
        if ("ruleSearch.bookList".equals(key)) return "搜索书籍列表";
        if ("ruleSearch.name".equals(key)) return "搜索书名";
        if ("ruleSearch.bookUrl".equals(key)) return "搜索书籍链接";
        if ("ruleBookInfo.name".equals(key)) return "详情书名";
        if ("ruleToc.chapterList".equals(key)) return "目录章节列表";
        if ("ruleToc.chapterName".equals(key)) return "目录章节名";
        if ("ruleToc.chapterUrl".equals(key)) return "目录章节链接";
        if ("ruleContent.content".equals(key)) return "正文内容";
        return key;
    }

    /**
     * 检查当前编辑字段的完整性。缺失的关键字段报 FAIL；可选名称缺失报 WARN。
     */
    public static List<Item> checkFields(String type, Map<String, String> flat) {
        List<Item> out = new ArrayList<>();
        boolean book = isBook(type);
        Map<String, String> values = flat == null ? new LinkedHashMap<String, String>() : flat;
        String[] required = book ? BOOK_REQUIRED : RSS_REQUIRED;
        for (String key : required) {
            String value = values.get(key);
            if (blank(value)) {
                out.add(new Item(Level.FAIL,
                        "缺少字段 " + fieldLabel(key) + "（" + key + "）"));
            } else {
                out.add(new Item(Level.OK,
                        "字段 " + fieldLabel(key) + "（" + key + "）"));
            }
        }
        String nameKey = book ? "bookSourceName" : "sourceName";
        if (blank(values.get(nameKey))) {
            out.add(new Item(Level.WARN,
                    "源名称未填写（生成 JSON 时会使用默认名称）"));
        }
        if (blank(values.get("header"))) {
            out.add(new Item(Level.WARN,
                    "请求头未提取：如果阅读里访问失败，请在编辑页请求头旁点「提取」"));
        }
        return out;
    }

    /**
     * 检查 buildSourceFor(type) 的结果能否序列化、关键字段是否非空。
     */
    public static List<Item> checkBuilt(String type, JSONObject built) {
        List<Item> out = new ArrayList<>();
        if (built == null) {
            out.add(new Item(Level.FAIL, "生成 JSON：构建结果为空"));
            return out;
        }
        String json;
        try {
            json = SourceJson.toExport(built);
        } catch (Exception e) {
            out.add(new Item(Level.FAIL, "生成 JSON：无法序列化：" + brief(e.getMessage(), 120)));
            return out;
        }
        boolean book = isBook(type);
        String[] required = book ? BOOK_REQUIRED : RSS_REQUIRED;
        List<String> missing = new ArrayList<>();
        for (String key : required) {
            if (blank(builtValue(built, key))) {
                missing.add(key + "（" + fieldLabel(key) + "）");
            }
        }
        if (!missing.isEmpty()) {
            out.add(new Item(Level.FAIL,
                    "生成 JSON：关键字段为空：" + join(missing, "、")));
        } else {
            out.add(new Item(Level.OK,
                    "生成 JSON：可构建（" + json.length() + " 字符），关键字段非空"));
        }
        return out;
    }

    private static String builtValue(JSONObject o, String key) {
        if (o == null) return "";
        int dot = key.indexOf('.');
        if (dot < 0) {
            return o.optString(key, "");
        }
        JSONObject section = o.optJSONObject(key.substring(0, dot));
        if (section == null) return "";
        return section.optString(key.substring(dot + 1), "");
    }

    /**
     * 选择可达性检查要抓取的地址：优先源 URL；书源没有源 URL 时保守回退到简单搜索地址。
     */
    public static String reachabilityUrl(String type, Map<String, String> flat,
                                         JSONObject built, String keyword) {
        String url = "";
        if (isBook(type)) {
            url = built == null ? "" : built.optString("bookSourceUrl", "");
            if (blank(url) && flat != null) url = flat.get("bookSourceUrl");
            if (blank(url)) {
                String search = built == null ? "" : built.optString("searchUrl", "");
                if (blank(search) && flat != null) search = flat.get("searchUrl");
                search = search == null ? "" : search.trim();
                if (!search.isEmpty() && !search.startsWith("<js>")
                        && !search.startsWith("@js:")) {
                    int comma = search.indexOf(',');
                    if (comma > 0) search = search.substring(0, comma);
                    if (search.startsWith("http://") || search.startsWith("https://")) {
                        String kw = blank(keyword) ? "测试" : keyword.trim();
                        String enc;
                        try {
                            enc = URLEncoder.encode(kw, "UTF-8");
                        } catch (Exception e) {
                            enc = kw;
                        }
                        url = search.replace("{{key}}", enc).replace("{{page}}", "1");
                    }
                }
            }
        } else {
            url = built == null ? "" : built.optString("sourceUrl", "");
            if (blank(url) && flat != null) url = flat.get("sourceUrl");
        }
        return url == null ? "" : url.trim();
    }

    /** 从 HTML 中提取页面标题，去掉标签并折叠空白。 */
    public static String extractTitle(String html) {
        if (html == null || html.isEmpty()) return "";
        Matcher m = TITLE_PATTERN.matcher(html);
        if (!m.find()) return "";
        String title = m.group(1).replaceAll("(?is)<[^>]+>", " ");
        title = title.replaceAll("\\s+", " ").trim();
        title = title.replace("&amp;", "&").replace("&lt;", "<")
                .replace("&gt;", ">").replace("&quot;", "\"")
                .replace("&#39;", "'").replace("&apos;", "'")
                .replace("&nbsp;", " ");
        return brief(title, 60);
    }

    /**
     * 在 /getBookSources 或 /getRssSources 的响应里按源 URL 找已保存的源。
     * 解析失败或找不到返回 null。
     */
    public static JSONObject findSourceByUrl(String body, String type, String url) {
        if (blank(body) || blank(url)) return null;
        String text = body.trim();
        JSONArray array = null;
        try {
            if (text.startsWith("[")) {
                array = new JSONArray(text);
            } else {
                JSONObject root = new JSONObject(text);
                array = root.optJSONArray("data");
            }
        } catch (Exception e) {
            return null;
        }
        if (array == null) return null;
        boolean book = isBook(type);
        String target = url.trim();
        for (int i = 0; i < array.length(); i++) {
            JSONObject o = array.optJSONObject(i);
            if (o == null) continue;
            String u = SourceJson.urlOf(o, book);
            if (u != null && u.trim().equals(target)) return o;
        }
        return null;
    }

    /** 与阅读调试日志的结束原因一起传入，生成保守的链路结果。 */
    public static final class LogParser {
        private final String type;
        private final boolean book;
        private final List<String> markers = new ArrayList<>();
        private int logCount = 0;

        private String errorLine = "";
        private boolean hasStackTrace = false;
        private boolean serverError = false;
        private String stage = "";
        private String entryMode = "";

        private boolean searchStarted = false;
        private boolean searchDone = false;
        private boolean noBooks = false;
        private boolean infoStarted = false;
        private boolean infoDone = false;
        private boolean infoSkipped = false;
        private boolean tocStarted = false;
        private boolean tocDone = false;
        private boolean noChapters = false;
        private boolean contentStarted = false;
        private boolean contentDone = false;
        private boolean fileSkip = false;
        private boolean exploreDone = false;
        private int searchCount = -1;
        private int tocCount = -1;
        private String pendingList = "";

        private boolean awaitingContentBody = false;
        private boolean collectingContent = false;
        private long contentChars = 0;

        private boolean rssStarted = false;
        private boolean rssDone = false;
        private boolean rssListDone = false;
        private boolean rssContentStarted = false;
        private boolean rssContentDone = false;
        private boolean rssEmpty = false;
        private boolean rssDescSkip = false;
        private boolean rssContentDefault = false;
        private int rssListCount = -1;

        public LogParser(String type) {
            this.type = type == null ? "rss" : type;
            this.book = isBook(this.type);
        }

        public synchronized int getLogCount() {
            return logCount;
        }

        public synchronized void accept(String raw) {
            if (raw == null) return;
            String line = TIMESTAMP_PATTERN.matcher(raw).replaceFirst("");
            String t = line.trim();
            if (t.isEmpty()) return;
            logCount++;

            if (awaitingContentBody) {
                awaitingContentBody = false;
                if (t.startsWith("└")) {
                    collectingContent = true;
                    String rest = t.substring(1).trim();
                    if (!rest.isEmpty()) addContent(rest.length());
                    return;
                }
                if (isMarkerLine(t)) {
                    // 没有内容行，继续按标记处理
                } else {
                    collectingContent = true;
                    addContent(t.length());
                    return;
                }
            }

            if (collectingContent) {
                if (isMarkerLine(t)) {
                    collectingContent = false;
                } else if (isExceptionLine(t)) {
                    collectingContent = false;
                    hasStackTrace = true;
                    if (errorLine.isEmpty()) errorLine = brief(t, 180);
                    return;
                } else {
                    addContent(t.length());
                    return;
                }
            }

            if (isExceptionLine(t)) {
                hasStackTrace = true;
                if (errorLine.isEmpty()) errorLine = brief(t, 180);
                return;
            }
            if (isStackTraceContinuation(t)) {
                hasStackTrace = true;
                return;
            }
            if (t.contains("数据必须为Json格式") || t.equals("不能为空")) {
                serverError = true;
                if (errorLine.isEmpty()) errorLine = brief(t, 180);
                return;
            }

            if (book) {
                if (t.startsWith("⇒开始搜索关键字")) {
                    entryMode = "search";
                    searchStarted = true;
                    stage = "搜索页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("⇒开始访问详情页")) {
                    entryMode = "detail";
                    stage = "详情页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("⇒开始访问发现页")) {
                    entryMode = "explore";
                    stage = "发现页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("⇒开始访问目录页")) {
                    entryMode = "toc";
                    tocStarted = true;
                    stage = "目录页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("⇒开始访问正文页")) {
                    entryMode = "content";
                    contentStarted = true;
                    stage = "正文页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︾开始解析搜索页")) {
                    searchStarted = true;
                    stage = "搜索页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽搜索页解析完成")) {
                    searchDone = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽未获取到书籍")) {
                    noBooks = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("◇书籍总数:")) {
                    searchCount = parseIntAfterColon(t);
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︾开始解析详情页")) {
                    infoStarted = true;
                    stage = "详情页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽详情页解析完成")) {
                    infoDone = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("≡已获取目录链接,跳过详情页")) {
                    infoSkipped = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︾开始解析目录页")) {
                    tocStarted = true;
                    stage = "目录页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽目录页解析完成")) {
                    tocDone = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("◇目录总数:")) {
                    tocCount = parseIntAfterColon(t);
                    addMarker(t);
                    return;
                }
                if (t.startsWith("≡没有正文章节")) {
                    noChapters = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︾开始解析正文页")) {
                    contentStarted = true;
                    stage = "正文页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽正文页解析完成")) {
                    contentDone = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("≡文件类书源跳过解析目录")) {
                    fileSkip = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︾开始解析发现页")) {
                    stage = "发现页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽发现页解析完成")) {
                    exploreDone = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("┌获取书籍列表")) {
                    pendingList = "search";
                    return;
                }
                if (t.startsWith("┌获取目录列表")) {
                    pendingList = "toc";
                    return;
                }
                if (t.startsWith("┌获取正文内容")) {
                    awaitingContentBody = true;
                    return;
                }
                if (t.startsWith("└列表大小:")) {
                    int n = parseIntAfterColon(t);
                    if ("search".equals(pendingList)) searchCount = n;
                    else if ("toc".equals(pendingList)) tocCount = n;
                    pendingList = "";
                    return;
                }
            } else {
                if (t.startsWith("︾开始解析内容页")) {
                    rssContentStarted = true;
                    stage = "内容页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︾开始解析")) {
                    rssStarted = true;
                    stage = "列表页";
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽解析完成")) {
                    rssDone = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽列表页解析完成")) {
                    rssListDone = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("︽内容页解析完成")) {
                    rssContentDone = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("⇒列表页解析成功，为空")) {
                    rssEmpty = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("⇒存在描述规则，不解析内容页")) {
                    rssDescSkip = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("⇒内容规则为空，默认获取整个网页")) {
                    rssContentDefault = true;
                    addMarker(t);
                    return;
                }
                if (t.startsWith("┌获取列表")) {
                    pendingList = "rss";
                    return;
                }
                if (t.startsWith("└列表大小:")) {
                    int n = parseIntAfterColon(t);
                    if ("rss".equals(pendingList)) rssListCount = n;
                    pendingList = "";
                    return;
                }
            }

            if (isFailureLine(t)) {
                if (errorLine.isEmpty()) errorLine = brief(t, 180);
                return;
            }
            if (isMarkerLine(t)) {
                addMarker(t);
            }
        }

        private void addContent(long len) {
            if (len <= 0) return;
            contentChars = Math.min(contentChars + len, 1000000L);
        }

        private void addMarker(String line) {
            if (blank(line)) return;
            markers.add(brief(line, 140));
            while (markers.size() > 8) markers.remove(0);
        }

        private boolean hasError() {
            return !errorLine.isEmpty() || hasStackTrace || serverError;
        }

        private String errorText() {
            if (!errorLine.isEmpty()) return errorLine;
            if (hasStackTrace) return "日志中出现异常堆栈";
            if (serverError) return "阅读返回了调试错误";
            return "";
        }

        private String stageName() {
            if (!blank(stage)) return stage;
            if (!blank(entryMode)) return entryMode;
            return "未知阶段";
        }

        private String endSuffix(String endReason) {
            return blank(endReason) ? "" : "；" + endReason;
        }

        /**
         * 根据已收到的日志生成清单。只有所有明确阶段都成功才返回 OK 结论。
         */
        public synchronized List<Item> result(String endReason) {
            List<Item> out = new ArrayList<>();
            String reason = endReason == null ? "" : endReason;
            boolean stageFail = false;
            if (book) {
                boolean searchReached = searchStarted || searchDone || searchCount >= 0 || noBooks;
                boolean detailReached = infoStarted || infoDone || infoSkipped
                        || tocStarted || tocDone || contentStarted || contentDone || fileSkip;
                boolean tocReached = tocStarted || tocDone || tocCount >= 0
                        || noChapters || contentStarted || contentDone || fileSkip;
                boolean contentReached = contentStarted || contentDone;

                if (searchReached) {
                    if (searchDone) {
                        if (searchCount > 0) {
                            out.add(new Item(Level.OK,
                                    "搜索页：解析完成，书籍 " + searchCount + " 本"));
                        } else if (searchCount == 0) {
                            stageFail = true;
                            out.add(new Item(Level.FAIL,
                                    "搜索页：解析完成，但书籍数为 0"));
                        } else {
                            out.add(new Item(Level.WARN,
                                    "搜索页：解析完成，但未解析到书籍数"));
                        }
                    } else if (noBooks) {
                        stageFail = true;
                        out.add(new Item(Level.FAIL,
                                "搜索页：未获取到书籍（关键词可能不匹配）"));
                    } else if (searchStarted) {
                        out.add(new Item(Level.WARN,
                                "搜索页：已开始解析，未收到完成标记" + endSuffix(reason)));
                    }
                }
                if (detailReached) {
                    if (infoDone) {
                        out.add(new Item(Level.OK, "详情页：解析完成"));
                    } else if (infoSkipped) {
                        out.add(new Item(Level.OK, "详情页：已跳过（使用搜索得到的目录链接）"));
                    } else if (infoStarted) {
                        out.add(new Item(Level.WARN,
                                "详情页：已开始解析，未收到完成标记" + endSuffix(reason)));
                    } else if (tocReached) {
                        out.add(new Item(Level.WARN, "详情页：未收到完成标记"));
                    }
                }
                if (tocReached) {
                    if (fileSkip) {
                        out.add(new Item(Level.OK, "目录页：文件类书源跳过目录解析"));
                    } else if (noChapters) {
                        stageFail = true;
                        out.add(new Item(Level.FAIL, "目录页：解析完成但没有正文章节"));
                    } else if (tocDone) {
                        if (tocCount > 0) {
                            out.add(new Item(Level.OK,
                                    "目录页：解析完成，章节 " + tocCount + " 章"));
                        } else if (tocCount == 0) {
                            stageFail = true;
                            out.add(new Item(Level.FAIL,
                                    "目录页：解析完成，但章节数为 0"));
                        } else {
                            out.add(new Item(Level.WARN,
                                    "目录页：解析完成，但未解析到章节数"));
                        }
                    } else if (tocStarted) {
                        out.add(new Item(Level.WARN,
                                "目录页：已开始解析，未收到完成标记" + endSuffix(reason)));
                    } else if (contentReached) {
                        out.add(new Item(Level.WARN, "目录页：未收到完成标记"));
                    }
                }
                if (contentReached) {
                    if (contentDone) {
                        if (contentChars > 0) {
                            out.add(new Item(Level.OK,
                                    "正文页：解析完成，正文有内容（已捕获 " + contentChars + " 字符）"));
                        } else {
                            stageFail = true;
                            out.add(new Item(Level.FAIL,
                                    "正文页：解析完成，但未捕获到正文内容"));
                        }
                    } else if (contentStarted) {
                        out.add(new Item(Level.WARN,
                                "正文页：已开始解析，未收到完成标记" + endSuffix(reason)));
                    }
                }

                if (hasError()) {
                    out.add(new Item(Level.FAIL,
                            "错误：在「" + stageName() + "」阶段出现异常：" + errorText()));
                    out.add(new Item(Level.FAIL,
                            "链路结论：未通过（" + stageName() + "阶段出错）"));
                } else if (noBooks) {
                    out.add(new Item(Level.FAIL, "链路结论：搜索未获取到书籍"));
                } else if (noChapters) {
                    out.add(new Item(Level.FAIL, "链路结论：目录没有正文章节"));
                } else if (stageFail) {
                    out.add(new Item(Level.FAIL, "链路结论：未通过（存在失败项）"));
                } else {
                    String mode = blank(entryMode) ? "search" : entryMode;
                    boolean needSearch = "search".equals(mode);
                    boolean needDetail = "search".equals(mode) || "detail".equals(mode)
                            || "explore".equals(mode);
                    boolean needToc = needDetail || "toc".equals(mode);
                    boolean needContent = needToc || "content".equals(mode);
                    List<String> missing = new ArrayList<>();
                    if (needSearch && !(searchDone && searchCount > 0)) missing.add("搜索页");
                    if (needDetail && !(infoDone || infoSkipped)) missing.add("详情页");
                    if (needToc && !fileSkip && !(tocDone && tocCount > 0)) missing.add("目录页");
                    if (needContent && !fileSkip
                            && !(contentDone && contentChars > 0)) missing.add("正文页");
                    if ("explore".equals(mode) && !exploreDone) missing.add("发现页");
                    if (missing.isEmpty()) {
                        if (fileSkip) {
                            out.add(new Item(Level.OK,
                                    "链路结论：搜索→详情→文件类书源通过"));
                        } else if ("content".equals(mode)) {
                            out.add(new Item(Level.OK,
                                    "链路结论：正文页解析通过"));
                        } else if ("toc".equals(mode)) {
                            out.add(new Item(Level.OK,
                                    "链路结论：目录→正文通过"));
                        } else if ("detail".equals(mode)) {
                            out.add(new Item(Level.OK,
                                    "链路结论：详情→目录→正文通过"));
                        } else {
                            out.add(new Item(Level.OK,
                                    "链路结论：搜索→详情→目录→正文全部通过"));
                        }
                    } else {
                        out.add(new Item(Level.WARN,
                                "链路结论：未确认全链路成功（缺少："
                                        + join(missing, "、") + endSuffix(reason) + "）"));
                    }
                }
            } else {
                if (rssEmpty) {
                    out.add(new Item(Level.FAIL, "列表页：解析成功，但列表为空"));
                } else if (rssListCount > 0) {
                    out.add(new Item(Level.OK,
                            "列表页：解析完成，列表 " + rssListCount + " 条"));
                } else if (rssListCount == 0) {
                    out.add(new Item(Level.FAIL, "列表页：解析完成，但列表条数为 0"));
                } else if (rssDone || rssListDone) {
                    out.add(new Item(Level.WARN, "列表页：解析完成，但未解析到列表条数"));
                } else if (rssStarted) {
                    out.add(new Item(Level.WARN,
                            "列表页：已开始解析，未收到完成标记" + endSuffix(reason)));
                } else {
                    out.add(new Item(Level.WARN, "未观察到订阅源解析日志"));
                }
                if (rssContentDone) {
                    out.add(new Item(Level.OK, "内容页：解析完成"));
                } else if (rssDescSkip) {
                    out.add(new Item(Level.WARN, "内容页：存在描述规则，阅读不会解析内容页"));
                } else if (rssContentDefault) {
                    out.add(new Item(Level.WARN, "内容页：内容规则为空，默认获取整个网页"));
                } else if (rssContentStarted) {
                    out.add(new Item(Level.WARN,
                            "内容页：已开始解析，未收到完成标记" + endSuffix(reason)));
                }
                if (hasError()) {
                    out.add(new Item(Level.FAIL,
                            "错误：在「" + stageName() + "」阶段出现异常：" + errorText()));
                    out.add(new Item(Level.FAIL,
                            "链路结论：未通过（" + stageName() + "阶段出错）"));
                } else if (rssEmpty) {
                    out.add(new Item(Level.FAIL, "链路结论：列表为空"));
                } else if (rssListCount == 0 && (rssDone || rssListDone)) {
                    out.add(new Item(Level.FAIL, "链路结论：列表条数为 0"));
                } else if (rssDescSkip) {
                    out.add(new Item(Level.WARN,
                            "链路结论：列表通过，但描述规则会阻止正文解析，请清空描述规则"));
                } else if (rssContentDefault) {
                    out.add(new Item(Level.WARN,
                            "链路结论：列表通过，但内容规则为空，阅读会读取整页"));
                } else if (rssListCount > 0 && !(rssDone || rssContentDone)) {
                    out.add(new Item(Level.WARN,
                            "链路结论：列表有数据但未确认解析完成（" + endSuffix(reason) + "）"));
                } else if ((rssDone || rssContentDone) && rssListCount > 0) {
                    String extra = rssContentDone ? "，内容页解析完成" : "";
                    out.add(new Item(Level.OK,
                            "链路结论：订阅源解析通过（列表 " + rssListCount + " 条" + extra + "）"));
                } else {
                    List<String> missing = new ArrayList<>();
                    if (!(rssDone || rssContentDone)) missing.add("解析完成标记");
                    if (rssListCount <= 0) missing.add("列表条数");
                    out.add(new Item(Level.WARN,
                            "链路结论：未确认订阅源链路成功（缺少："
                                    + join(missing, "、") + endSuffix(reason) + "）"));
                }
            }
            return out;
        }

        /** 结论不是 OK 时用于保留关键日志摘要；不包含正文内容。 */
        public synchronized List<String> keyLogLines() {
            List<String> out = new ArrayList<>();
            for (String marker : markers) out.add(brief(marker, 140));
            if (!errorLine.isEmpty()) out.add("错误：" + brief(errorLine, 140));
            while (out.size() > 8) out.remove(0);
            return out;
        }
    }

    // ---------------------------------------------------------------------

    private static boolean isMarkerLine(String t) {
        if (t == null || t.isEmpty()) return false;
        char c = t.charAt(0);
        return c == '︾' || c == '︽' || c == '≡' || c == '◇' || c == '┌'
                || c == '└' || c == '⇒';
    }

    private static boolean isExceptionLine(String t) {
        if (t == null || t.isEmpty()) return false;
        if (t.startsWith("Caused by:") || t.startsWith("Suppressed:")) return true;
        return EXCEPTION_PATTERN.matcher(t).matches();
    }

    private static boolean isStackTraceContinuation(String t) {
        if (t == null) return false;
        return t.startsWith("at ") || t.startsWith("... ")
                || t.matches("^\\.\\.\\. \\d+ more$");
    }

    private static boolean isFailureLine(String t) {
        if (t == null || t.isEmpty()) return false;
        if (!isMarkerLine(t)) return false;
        return t.contains("获取失败") || t.contains("解析失败")
                || t.contains("请求失败") || t.contains("连接失败");
    }

    private static int parseIntAfterColon(String t) {
        if (t == null) return -1;
        int colon = t.indexOf(':');
        if (colon < 0) return -1;
        String s = t.substring(colon + 1).trim();
        StringBuilder digits = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c >= '0' && c <= '9') digits.append(c);
            else if (digits.length() > 0) break;
        }
        if (digits.length() == 0) return -1;
        try {
            return Integer.parseInt(digits.toString());
        } catch (Exception e) {
            return -1;
        }
    }

    private static String brief(String s, int max) {
        if (s == null) return "";
        String t = s.replace('\r', ' ').replace('\n', ' ').trim();
        if (t.length() <= max) return t;
        return t.substring(0, Math.max(0, max - 1)) + "…";
    }

    private static String join(List<String> parts, String sep) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.size(); i++) {
            if (i > 0) sb.append(sep);
            sb.append(parts.get(i));
        }
        return sb.toString();
    }
}
