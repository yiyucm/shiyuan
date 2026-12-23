package cn.shiyuan;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * 写入阅读 App 前的本地快照。只保存在应用私有目录，不上传网络。
 * 每条快照记录一次推送/删除前的旧源，回滚时按快照恢复。
 */
public final class SourceBackup {
    private static final String FILE_NAME = "source-backups.json";
    private static final int MAX_COUNT = 40;

    private SourceBackup() {
    }

    public static JSONObject snapshot(String type, String url, String name, String action,
                                      JSONObject oldSource) throws Exception {
        JSONObject o = new JSONObject();
        o.put("id", System.currentTimeMillis());
        o.put("time", System.currentTimeMillis());
        o.put("type", type == null ? "" : type);
        o.put("url", url == null ? "" : url);
        o.put("name", name == null ? "" : name);
        o.put("action", action == null ? "" : action);
        o.put("existed", oldSource != null);
        if (oldSource != null) o.put("source", new JSONObject(oldSource.toString()));
        return o;
    }

    public static synchronized JSONObject add(Context context, JSONObject snap) throws Exception {
        JSONArray list = load(context);
        long id = snap.optLong("id", System.currentTimeMillis());
        if (list.length() > 0) {
            JSONObject last = list.optJSONObject(list.length() - 1);
            long lastId = last == null ? 0 : last.optLong("id", 0);
            if (id <= lastId) id = lastId + 1;
        }
        snap.put("id", id);
        list.put(snap);
        while (list.length() > MAX_COUNT) list.remove(0);
        save(context, list);
        return snap;
    }

    public static synchronized void remove(Context context, long id) {
        try {
            JSONArray list = load(context);
            JSONArray next = new JSONArray();
            for (int i = 0; i < list.length(); i++) {
                JSONObject o = list.optJSONObject(i);
                if (o != null && o.optLong("id", 0) != id) next.put(o);
            }
            save(context, next);
        } catch (Exception ignored) {
        }
    }

    public static synchronized JSONObject latest(Context context) {
        JSONArray list = load(context);
        return list.length() == 0 ? null : list.optJSONObject(list.length() - 1);
    }

    public static synchronized List<JSONObject> list(Context context) {
        JSONArray list = load(context);
        List<JSONObject> out = new ArrayList<JSONObject>();
        for (int i = list.length() - 1; i >= 0; i--) {
            JSONObject o = list.optJSONObject(i);
            if (o != null) out.add(o);
        }
        return out;
    }

    private static JSONArray load(Context context) {
        JSONArray out = new JSONArray();
        File file = new File(context.getFilesDir(), FILE_NAME);
        if (!file.isFile()) return out;
        FileInputStream in = null;
        try {
            in = new FileInputStream(file);
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] data = new byte[4096];
            int n;
            while ((n = in.read(data)) > 0) buf.write(data, 0, n);
            String text = new String(buf.toByteArray(), StandardCharsets.UTF_8).trim();
            if (!text.isEmpty()) out = new JSONArray(text);
        } catch (Exception ignored) {
        } finally {
            if (in != null) try { in.close(); } catch (Exception ignored) {}
        }
        return out;
    }

    private static void save(Context context, JSONArray list) throws Exception {
        File file = new File(context.getFilesDir(), FILE_NAME);
        File tmp = new File(context.getFilesDir(), FILE_NAME + ".tmp");
        FileOutputStream out = null;
        try {
            out = new FileOutputStream(tmp);
            out.write(list.toString().getBytes(StandardCharsets.UTF_8));
            out.flush();
            out.close();
            out = null;
            if (!tmp.renameTo(file)) {
                if (file.exists() && !file.delete()) throw new Exception("旧备份文件无法替换");
                if (!tmp.renameTo(file)) throw new Exception("备份文件无法保存");
            }
        } finally {
            if (out != null) try { out.close(); } catch (Exception ignored) {}
            if (tmp.exists()) try { tmp.delete(); } catch (Exception ignored) {}
        }
    }
}
