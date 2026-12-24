package cn.shiyuan;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** Pure formatting for the multi-page self-check result text; no Android dependencies. */
final class SelfCheckReport {
    private SelfCheckReport() {}

    static String format(List<JSONObject> results, List<String> errors,
                         boolean image, boolean text, boolean video, boolean hasPageSel) {
        StringBuilder sb = new StringBuilder();
        int total = 0;
        if (results.isEmpty()) sb.append("没有拿到页面结果。\n");
        for (int i = 0; i < results.size(); i++) {
            JSONObject r = results.get(i);
            int pg = r.optInt("page", i + 1);
            sb.append("第 ").append(pg).append(" 页：");
            List<String> parts = new ArrayList<>();
            if (image) parts.add("图片 " + r.optInt("images"));
            if (text) parts.add("文字 " + r.optInt("textLen") + " 字");
            if (video) {
                String vp = "视频 " + r.optInt("videos");
                if (r.optInt("episodes") > 0) vp += " · 选集 " + r.optInt("episodes");
                parts.add(vp);
            }
            String tag = r.optString("tag", "");
            if (!tag.isEmpty()) parts.add("标题 " + tag);
            sb.append(join(parts, " · "));
            if (image && r.optInt("images") == 0) sb.append("  ⚠ 图片 0");
            if (text && r.optInt("textLen") == 0) sb.append("  ⚠ 文字 0");
            if (video && r.optInt("videos") == 0) sb.append("  ⚠ 视频 0");
            sb.append("\n");
            if (i == 0) {
                total = r.optInt("total", 0);
                sb.append("  总页数：").append(total > 0 ? String.valueOf(total) : "未识别");
                String next = r.optString("next", "");
                if (!next.isEmpty()) sb.append(" · 下一页：").append(next);
                sb.append("\n");
            }
            if (text && r.optInt("textLen") > 0) {
                String sample = r.optString("textSample", "");
                if (!sample.isEmpty()) sb.append("  文字样例：").append(sample).append("\n");
            }
        }
        for (String e : errors) sb.append(e).append("\n");
        if (results.size() < 2 && hasPageSel) sb.append("提示：只测到 1 页，可能下一页未识别或已到末页。\n");
        return sb.toString().trim();
    }

    private static String join(List<String> parts, String sep) {
        if (parts == null || parts.isEmpty()) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.size(); i++) {
            if (i > 0) sb.append(sep);
            sb.append(parts.get(i));
        }
        return sb.toString();
    }
}
