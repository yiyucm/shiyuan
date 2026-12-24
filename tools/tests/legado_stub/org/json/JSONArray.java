package org.json;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * 仅用于 tools/tests 的纯 Java 并发测试：提供 LegadoClient 用到的最小 org.json 实现。
 * 不参与 APK 构建（Android 自带 org.json）。
 */
public class JSONArray {
    private final List<Object> data = new ArrayList<Object>();

    public JSONArray() {
    }

    public JSONArray(String text) {
        Object v = new JSONObject.Parser(text).parseValue();
        if (!(v instanceof List)) {
            throw new IllegalArgumentException("不是 JSON 数组");
        }
        @SuppressWarnings("unchecked")
        List<Object> list = (List<Object>) v;
        data.addAll(list);
    }

    public JSONArray put(Object value) {
        data.add(value == null ? JSONObject.NULL : value);
        return this;
    }

    public int length() {
        return data.size();
    }

    public JSONObject optJSONObject(int index) {
        if (index < 0 || index >= data.size()) {
            return null;
        }
        Object v = data.get(index);
        if (v instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> m = (Map<String, Object>) v;
            JSONObject obj = new JSONObject();
            for (Map.Entry<String, Object> e : m.entrySet()) {
                obj.put(e.getKey(), e.getValue());
            }
            return obj;
        }
        return null;
    }

    @Override
    public String toString() {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < data.size(); i++) {
            if (i > 0) {
                sb.append(',');
            }
            Object v = data.get(i);
            if (v == null || v == JSONObject.NULL) {
                sb.append("null");
            } else if (v instanceof String) {
                sb.append(JSONObject.quote((String) v));
            } else {
                sb.append(v.toString());
            }
        }
        return sb.append(']').toString();
    }
}
