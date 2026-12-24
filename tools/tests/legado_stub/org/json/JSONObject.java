package org.json;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 仅用于 tools/tests 的纯 Java 并发测试：提供 LegadoClient 用到的最小 org.json 实现。
 * 不参与 APK 构建（Android 自带 org.json）。
 */
public class JSONObject {
    public static final Object NULL = new Object() {
        @Override
        public String toString() {
            return "null";
        }
    };

    private final Map<String, Object> data = new LinkedHashMap<String, Object>();

    public JSONObject() {
    }

    public JSONObject(String text) {
        Object v = new Parser(text).parseValue();
        if (!(v instanceof Map)) {
            throw new IllegalArgumentException("不是 JSON 对象");
        }
        @SuppressWarnings("unchecked")
        Map<String, Object> m = (Map<String, Object>) v;
        data.putAll(m);
    }

    public JSONObject put(String key, Object value) {
        data.put(key, value == null ? NULL : value);
        return this;
    }

    public boolean has(String key) {
        return data.containsKey(key);
    }

    public Object opt(String key) {
        return data.get(key);
    }

    public boolean optBoolean(String key, boolean fallback) {
        Object v = data.get(key);
        if (v instanceof Boolean) {
            return (Boolean) v;
        }
        return fallback;
    }

    public JSONArray optJSONArray(String key) {
        Object v = data.get(key);
        return v instanceof JSONArray ? (JSONArray) v : null;
    }

    static String quote(String s) {
        StringBuilder sb = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': sb.append("\\\""); break;
                case '\\': sb.append("\\\\"); break;
                case '\n': sb.append("\\n"); break;
                case '\r': sb.append("\\r"); break;
                case '\t': sb.append("\\t"); break;
                default: sb.append(c);
            }
        }
        return sb.append('"').toString();
    }

    @Override
    public String toString() {
        StringBuilder sb = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, Object> e : data.entrySet()) {
            if (!first) {
                sb.append(',');
            }
            first = false;
            sb.append(quote(e.getKey())).append(':').append(render(e.getValue()));
        }
        return sb.append('}').toString();
    }

    private static String render(Object v) {
        if (v == null || v == NULL) {
            return "null";
        }
        if (v instanceof String) {
            return quote((String) v);
        }
        if (v instanceof JSONObject || v instanceof JSONArray) {
            return v.toString();
        }
        return String.valueOf(v);
    }

    /** 极简 JSON 解析器，仅覆盖测试响应与源的常见结构。 */
    static final class Parser {
        private final String s;
        private int i;

        Parser(String s) {
            this.s = s == null ? "" : s.trim();
        }

        Object parseValue() {
            skipWs();
            if (i >= s.length()) {
                throw new IllegalArgumentException("空 JSON");
            }
            char c = s.charAt(i);
            if (c == '{') {
                return parseObject();
            }
            if (c == '[') {
                return parseArray();
            }
            if (c == '"') {
                return parseString();
            }
            int start = i;
            while (i < s.length() && ",]} \t\r\n".indexOf(s.charAt(i)) < 0) {
                i++;
            }
            String token = s.substring(start, i);
            if ("null".equals(token)) {
                return NULL;
            }
            if ("true".equals(token)) {
                return Boolean.TRUE;
            }
            if ("false".equals(token)) {
                return Boolean.FALSE;
            }
            return token;
        }

        private Map<String, Object> parseObject() {
            Map<String, Object> out = new LinkedHashMap<String, Object>();
            i++;
            skipWs();
            if (peek('}')) {
                i++;
                return out;
            }
            while (true) {
                skipWs();
                String key = parseString();
                skipWs();
                expect(':');
                out.put(key, parseValue());
                skipWs();
                if (peek(',')) {
                    i++;
                    continue;
                }
                expect('}');
                return out;
            }
        }

        private List<Object> parseArray() {
            List<Object> out = new ArrayList<Object>();
            i++;
            skipWs();
            if (peek(']')) {
                i++;
                return out;
            }
            while (true) {
                out.add(parseValue());
                skipWs();
                if (peek(',')) {
                    i++;
                    continue;
                }
                expect(']');
                return out;
            }
        }

        private String parseString() {
            expect('"');
            StringBuilder sb = new StringBuilder();
            while (i < s.length()) {
                char c = s.charAt(i++);
                if (c == '"') {
                    return sb.toString();
                }
                if (c == '\\' && i < s.length()) {
                    char e = s.charAt(i++);
                    switch (e) {
                        case 'n': sb.append('\n'); break;
                        case 'r': sb.append('\r'); break;
                        case 't': sb.append('\t'); break;
                        case 'u':
                            if (i + 4 <= s.length()) {
                                sb.append((char) Integer.parseInt(s.substring(i, i + 4), 16));
                                i += 4;
                            }
                            break;
                        default: sb.append(e);
                    }
                } else {
                    sb.append(c);
                }
            }
            throw new IllegalArgumentException("字符串未闭合");
        }

        private void skipWs() {
            while (i < s.length() && Character.isWhitespace(s.charAt(i))) {
                i++;
            }
        }

        private boolean peek(char c) {
            return i < s.length() && s.charAt(i) == c;
        }

        private void expect(char c) {
            if (!peek(c)) {
                throw new IllegalArgumentException("JSON 语法错误，期望 " + c);
            }
            i++;
        }
    }
}
