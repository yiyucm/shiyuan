package cn.shiyuan;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.net.URL;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * 拾源源 JSON 的构建、导出与解析。
 *
 * <p>订阅源（RSS）与书源（BookSource）的字段、默认值及兼容规则与旧版页面中的
 * {@code buildJSON()} / {@code importSource()} 保持一致。</p>
 */
public final class SourceJson {

    /** 与旧版 buildJSON 的 /^\s*<js>/i 一致。 */
    private static final Pattern JS_CONTENT = Pattern.compile("^\\s*<js>", Pattern.CASE_INSENSITIVE);

    private static final String[] BOOK_RULE_SECTIONS = {
            "ruleSearch", "ruleExplore", "ruleBookInfo", "ruleToc", "ruleContent"
    };

    private static final String FALLBACK_RSS_NAME = "拾源生成订阅源";
    private static final String FALLBACK_BOOK_NAME = "拾源生成书源";

    private SourceJson() {
    }

    /**
     * 构建订阅源对象（对应旧版 buildJSON 的 rss 分支）。
     *
     * @param rules         扁平字段表，key 为 sourceName / ruleArticles 等
     * @param enabled       是否启用
     * @param singleUrl     是否单页（为 true 时 sortUrl 只保留第一行）
     * @param cookieJar     是否启用 CookieJar（旧版 RSS 漏写，这里始终写出）
     * @param enableJs      是否启用 JS（ruleContent 以 {@code <js>} 开头时自动启用）
     * @param loadWithBaseUrl 是否用源地址补全相对链接（同上自动启用）
     */
    public static JSONObject buildRss(Map<String, String> rules,
                                      boolean enabled,
                                      boolean singleUrl,
                                      boolean cookieJar,
                                      boolean enableJs,
                                      boolean loadWithBaseUrl) {
        String ruleContent = get(rules, "ruleContent");
        boolean jsRule = JS_CONTENT.matcher(ruleContent).find();
        String sourceUrl = get(rules, "sourceUrl");

        String sourceName = get(rules, "sourceName");
        if (sourceName.isEmpty()) {
            sourceName = defaultRssSourceName(sourceUrl);
        }

        String sortUrl = get(rules, "sortUrl");
        if (singleUrl) {
            sortUrl = firstLine(sortUrl);
        }

        JSONObject o = new JSONObject();
        put(o, "sourceName", sourceName);
        put(o, "sourceUrl", sourceUrl);
        put(o, "sourceIcon", get(rules, "sourceIcon"));
        put(o, "sourceGroup", get(rules, "sourceGroup"));
        put(o, "sourceComment", get(rules, "sourceComment"));
        put(o, "sortUrl", sortUrl);
        put(o, "loginUrl", get(rules, "loginUrl"));
        put(o, "loginUi", get(rules, "loginUi"));
        put(o, "loginCheckJs", get(rules, "loginCheckJs"));
        put(o, "coverDecodeJs", get(rules, "coverDecodeJs"));
        put(o, "header", get(rules, "header"));
        put(o, "variableComment", get(rules, "variableComment"));
        put(o, "singleUrl", singleUrl);
        put(o, "enabled", enabled);
        put(o, "enabledCookieJar", cookieJar);
        put(o, "enableJs", enableJs || jsRule);
        put(o, "loadWithBaseUrl", loadWithBaseUrl || jsRule);
        put(o, "articleStyle", 0);
        put(o, "customOrder", 0);
        put(o, "ruleArticles", get(rules, "ruleArticles"));
        put(o, "ruleTitle", get(rules, "ruleTitle"));
        put(o, "rulePubDate", get(rules, "rulePubDate"));
        put(o, "ruleDescription", get(rules, "ruleDescription"));
        put(o, "ruleImage", get(rules, "ruleImage"));
        put(o, "ruleLink", get(rules, "ruleLink"));
        put(o, "ruleContent", ruleContent);
        put(o, "style", get(rules, "style"));
        put(o, "injectJs", get(rules, "injectJs"));
        put(o, "contentWhitelist", get(rules, "contentWhitelist"));
        put(o, "contentBlacklist", get(rules, "contentBlacklist"));

        String urlRule = get(rules, "urlRule");
        if (!urlRule.isEmpty()) {
            put(o, "urlRule", urlRule);
        }
        // 旧版导出只写 ruleNextPage；导入侧兼容旧键 ruleNextArticles。
        String nextRule = get(rules, "ruleNextPage");
        if (nextRule.isEmpty()) {
            nextRule = get(rules, "ruleNextArticles");
        }
        if (!nextRule.isEmpty()) {
            put(o, "ruleNextPage", nextRule);
        }
        return o;
    }

    /**
     * 构建书源对象（对应旧版 buildJSON 的 book 分支）。
     *
     * <p>rules 中使用 {@code ruleSearch.bookList} 这样的扁平 key；五个 rule*
     * 对象即使没有任何字段也会保留。</p>
     */
    public static JSONObject buildBook(Map<String, String> rules,
                                       boolean enabled,
                                       boolean cookieJar) {
        JSONObject ruleSearch = new JSONObject();
        JSONObject ruleExplore = new JSONObject();
        JSONObject ruleBookInfo = new JSONObject();
        JSONObject ruleToc = new JSONObject();
        JSONObject ruleContent = new JSONObject();

        if (rules != null) {
            for (Map.Entry<String, String> entry : rules.entrySet()) {
                String key = entry.getKey();
                if (key == null || !key.startsWith("rule")) {
                    continue;
                }
                int dot = key.indexOf('.');
                if (dot <= 0 || dot == key.length() - 1) {
                    continue;
                }
                String section = key.substring(0, dot);
                String field = key.substring(dot + 1);
                JSONObject target = null;
                if ("ruleSearch".equals(section)) {
                    target = ruleSearch;
                } else if ("ruleExplore".equals(section)) {
                    target = ruleExplore;
                } else if ("ruleBookInfo".equals(section)) {
                    target = ruleBookInfo;
                } else if ("ruleToc".equals(section)) {
                    target = ruleToc;
                } else if ("ruleContent".equals(section)) {
                    target = ruleContent;
                }
                String value = entry.getValue();
                if (target != null && value != null) {
                    put(target, field, value);
                }
            }
        }

        String bookSourceUrl = get(rules, "bookSourceUrl");
        String bookSourceName = get(rules, "bookSourceName");
        if (bookSourceName.isEmpty()) {
            bookSourceName = defaultBookSourceName(bookSourceUrl);
        }
        String searchUrl = get(rules, "searchUrl");
        if (searchUrl.isEmpty()) {
            searchUrl = "/search?q={{key}}";
        }

        JSONObject o = new JSONObject();
        put(o, "bookSourceName", bookSourceName);
        put(o, "bookSourceUrl", bookSourceUrl);
        put(o, "bookSourceGroup", get(rules, "bookSourceGroup"));
        put(o, "bookSourceComment", get(rules, "bookSourceComment"));
        put(o, "bookSourceType", 0);
        put(o, "bookUrlPattern", "");
        put(o, "customOrder", 0);
        put(o, "enabled", enabled);
        put(o, "enabledCookieJar", cookieJar);
        put(o, "enabledExplore", true);
        put(o, "searchUrl", searchUrl);
        put(o, "exploreUrl", get(rules, "exploreUrl"));
        put(o, "lastUpdateTime", System.currentTimeMillis());
        put(o, "respondTime", 180000);
        put(o, "weight", 0);
        put(o, "header", get(rules, "header"));
        put(o, "ruleSearch", ruleSearch);
        put(o, "ruleExplore", ruleExplore);
        put(o, "ruleBookInfo", ruleBookInfo);
        put(o, "ruleToc", ruleToc);
        put(o, "ruleContent", ruleContent);
        return o;
    }

    /**
     * 把单个源对象序列化为 JSON 对象字符串（不带最外层数组括号）。
     */
    public static String toJson(JSONObject source) {
        if (source == null) {
            throw new IllegalArgumentException("source == null");
        }
        StringBuilder out = new StringBuilder();
        try {
            writeValue(out, source, 0);
        } catch (JSONException e) {
            throw new IllegalStateException("无法序列化源 JSON", e);
        }
        return out.toString();
    }

    /**
     * 把单个源对象导出为 JSON 数组字符串（缩进 2 空格），可直接粘贴进 Legado。
     */
    public static String toExport(JSONObject source) {
        if (source == null) {
            throw new IllegalArgumentException("source == null");
        }
        JSONArray array = new JSONArray();
        array.put(source);
        StringBuilder out = new StringBuilder();
        try {
            writeValue(out, array, 0);
        } catch (JSONException e) {
            throw new IllegalStateException("无法序列化源 JSON", e);
        }
        return out.toString();
    }

    /**
     * 解析粘贴文本中的第一个源对象，兼容 JSON 数组（取第一项）或单个对象。
     *
     * @throws JSONException 文本为空、不是合法 JSON、数组为空或首项不是对象
     */
    public static JSONObject parseFirst(String text) throws JSONException {
        if (text == null) {
            throw new JSONException("源 JSON 为空");
        }
        String s = text.trim();
        if (s.startsWith("\uFEFF")) {
            s = s.substring(1).trim();
        }
        if (s.isEmpty()) {
            throw new JSONException("源 JSON 为空");
        }
        if (s.startsWith("[")) {
            JSONArray array = new JSONArray(s);
            if (array.length() == 0) {
                throw new JSONException("源 JSON 数组为空");
            }
            Object first = array.get(0);
            if (!(first instanceof JSONObject)) {
                throw new JSONException("源 JSON 数组第一项不是对象");
            }
            return (JSONObject) first;
        }
        if (s.startsWith("{")) {
            return new JSONObject(s);
        }
        throw new JSONException("源 JSON 必须是对象或对象数组");
    }

    /**
     * 判断对象是否为书源。规则与旧版导入一致：bookSourceUrl / bookSourceName 为真，
     * 或存在 ruleSearch / ruleExplore / ruleBookInfo / ruleToc。
     *
     * <p>RSS 也有字符串字段 ruleContent，只有 ruleContent 为对象时才据此判为书源。</p>
     */
    public static boolean isBook(JSONObject o) {
        if (o == null) {
            return false;
        }
        if (isTruthy(o.opt("bookSourceUrl")) || isTruthy(o.opt("bookSourceName"))) {
            return true;
        }
        for (String section : BOOK_RULE_SECTIONS) {
            Object value = o.opt(section);
            if ("ruleContent".equals(section)) {
                // 订阅源的 ruleContent 是字符串规则，不能据此判为书源。
                if (value instanceof JSONObject) {
                    return true;
                }
            } else if (isTruthy(value)) {
                return true;
            }
        }
        return false;
    }

    /** 取源名称；缺失时返回空字符串。 */
    public static String nameOf(JSONObject o, boolean book) {
        if (o == null) {
            return "";
        }
        return o.optString(book ? "bookSourceName" : "sourceName", "");
    }

    /** 取源地址；缺失时返回空字符串。 */
    public static String urlOf(JSONObject o, boolean book) {
        if (o == null) {
            return "";
        }
        return o.optString(book ? "bookSourceUrl" : "sourceUrl", "");
    }

    /**
     * 把源对象摊平成可编辑的字符串表。
     *
     * <p>书源会把嵌套的 ruleSearch / ruleExplore / ruleBookInfo / ruleToc /
     * ruleContent 展开为 {@code ruleSearch.bookList} 形式的 key；订阅源直接复制
     * 顶层字段。非字符串值统一转成字符串，null 字段跳过。</p>
     */
    public static Map<String, String> toFlatMap(JSONObject o, boolean book) {
        Map<String, String> flat = new LinkedHashMap<>();
        if (o == null) {
            return flat;
        }
        Iterator<String> keys = o.keys();
        while (keys.hasNext()) {
            String key = keys.next();
            Object value = o.opt(key);
            if (value == null || JSONObject.NULL.equals(value)) {
                continue;
            }
            if (book && value instanceof JSONObject && isRuleSection(key)) {
                JSONObject section = (JSONObject) value;
                Iterator<String> innerKeys = section.keys();
                while (innerKeys.hasNext()) {
                    String innerKey = innerKeys.next();
                    Object innerValue = section.opt(innerKey);
                    if (innerValue == null || JSONObject.NULL.equals(innerValue)) {
                        continue;
                    }
                    flat.put(key + "." + innerKey, stringify(innerValue));
                }
                continue;
            }
            flat.put(key, stringify(value));
        }
        return flat;
    }

    /** 从 URL 的 host 猜订阅源默认名称；无法解析时返回“拾源生成订阅源”。 */
    public static String defaultRssSourceName(String url) {
        String guessed = guessNameFromUrl(url);
        return guessed.isEmpty() ? FALLBACK_RSS_NAME : guessed;
    }

    /** 从 URL 的 host 猜书源默认名称；无法解析时返回“拾源生成书源”。 */
    public static String defaultBookSourceName(String url) {
        String guessed = guessNameFromUrl(url);
        return guessed.isEmpty() ? FALLBACK_BOOK_NAME : guessed;
    }

    // ---------------------------------------------------------------------

    private static String get(Map<String, String> rules, String key) {
        if (rules == null) {
            return "";
        }
        String value = rules.get(key);
        return value == null ? "" : value;
    }

    private static void put(JSONObject o, String key, Object value) {
        try {
            o.put(key, value);
        } catch (JSONException e) {
            throw new IllegalStateException("无法写入字段 " + key, e);
        }
    }

    private static String firstLine(String text) {
        if (text == null) {
            return "";
        }
        int index = text.indexOf('\n');
        String line = index >= 0 ? text.substring(0, index) : text;
        if (line.endsWith("\r")) {
            line = line.substring(0, line.length() - 1);
        }
        return line;
    }

    private static boolean isRuleSection(String key) {
        for (String section : BOOK_RULE_SECTIONS) {
            if (section.equals(key)) {
                return true;
            }
        }
        return false;
    }

    /**
     * 近似 JS 的真值判断：空串、0、false、null 为假；对象/数组为真。
     */
    private static boolean isTruthy(Object value) {
        if (value == null || JSONObject.NULL.equals(value)) {
            return false;
        }
        if (value instanceof String) {
            return !((String) value).isEmpty();
        }
        if (value instanceof Boolean) {
            return (Boolean) value;
        }
        if (value instanceof Number) {
            return ((Number) value).doubleValue() != 0.0;
        }
        return true;
    }

    private static String stringify(Object value) {
        if (value == null || JSONObject.NULL.equals(value)) {
            return "";
        }
        if (value instanceof String) {
            return (String) value;
        }
        if (value instanceof Boolean || value instanceof Number) {
            return String.valueOf(value);
        }
        return value.toString();
    }

    /**
     * 以 2 空格缩进输出 JSON（等价于旧版 JSON.stringify(value, null, 2) 的排版），
     * 不依赖具体 org.json 实现的 toString(indent) 格式差异。
     */
    private static void writeValue(StringBuilder out, Object value, int depth)
            throws JSONException {
        if (value == null || JSONObject.NULL.equals(value)) {
            out.append("null");
            return;
        }
        if (value instanceof String) {
            out.append(JSONObject.quote((String) value));
            return;
        }
        if (value instanceof Number) {
            out.append(JSONObject.numberToString((Number) value));
            return;
        }
        if (value instanceof Boolean) {
            out.append(value.toString());
            return;
        }
        if (value instanceof JSONObject) {
            JSONObject object = (JSONObject) value;
            if (object.length() == 0) {
                out.append("{}");
                return;
            }
            out.append("{\n");
            Iterator<String> keys = object.keys();
            while (keys.hasNext()) {
                String key = keys.next();
                indent(out, depth + 1);
                out.append(JSONObject.quote(key)).append(": ");
                writeValue(out, object.opt(key), depth + 1);
                if (keys.hasNext()) {
                    out.append(',');
                }
                out.append('\n');
            }
            indent(out, depth);
            out.append('}');
            return;
        }
        if (value instanceof JSONArray) {
            JSONArray array = (JSONArray) value;
            if (array.length() == 0) {
                out.append("[]");
                return;
            }
            out.append("[\n");
            for (int i = 0; i < array.length(); i++) {
                indent(out, depth + 1);
                writeValue(out, array.opt(i), depth + 1);
                if (i < array.length() - 1) {
                    out.append(',');
                }
                out.append('\n');
            }
            indent(out, depth);
            out.append(']');
            return;
        }
        out.append(JSONObject.quote(String.valueOf(value)));
    }

    private static void indent(StringBuilder out, int depth) {
        for (int i = 0; i < depth; i++) {
            out.append("  ");
        }
    }

    /**
     * 旧版 guessSourceName 的等价实现：去掉 www.，取 host 第一段并首字母大写。
     */
    private static String guessNameFromUrl(String url) {
        if (url == null) {
            return "";
        }
        String trimmed = url.trim();
        if (trimmed.isEmpty()) {
            return "";
        }
        try {
            URL parsed = new URL(trimmed);
            String host = parsed.getHost();
            if (host == null) {
                return "";
            }
            host = host.toLowerCase(Locale.ROOT);
            if (host.startsWith("www.")) {
                host = host.substring(4);
            }
            int dot = host.indexOf('.');
            String main = dot > 0 ? host.substring(0, dot) : host;
            if (main.isEmpty()) {
                return "";
            }
            return Character.toUpperCase(main.charAt(0)) + main.substring(1);
        } catch (Exception e) {
            return "";
        }
    }
}
