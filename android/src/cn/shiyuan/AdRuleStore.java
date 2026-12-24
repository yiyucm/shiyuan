package cn.shiyuan;

import org.json.JSONArray;
import org.json.JSONObject;

import java.net.URL;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Pure ad-rule model/store: stable ids, JSON persistence/migration,
 * site scope matching, category grouping and import/export.
 * No Android dependencies so the logic can be unit-tested directly.
 */
final class AdRuleStore {
    static final class Rule {
        String id = "";
        String sel = "";
        String scope = "*";
        boolean enabled = true;

        Rule(String id, String sel, String scope, boolean enabled) {
            this.id = id == null ? "" : id;
            this.sel = sel;
            this.scope = scope;
            this.enabled = enabled;
        }
    }

    private final List<Rule> rules = new ArrayList<>();

    List<Rule> rules() { return rules; }
    int size() { return rules.size(); }
    boolean isEmpty() { return rules.isEmpty(); }
    Rule get(int index) { return rules.get(index); }
    void clear() { rules.clear(); }
    void removeAll(List<Rule> list) { rules.removeAll(list); }

    int indexOfId(String id) {
        if (id == null) return -1;
        for (int i = 0; i < rules.size(); i++) {
            Rule r = rules.get(i);
            if (r != null && id.equals(r.id)) return i;
        }
        return -1;
    }

    Rule removeById(String id) {
        int at = indexOfId(id);
        return at < 0 ? null : rules.remove(at);
    }

    boolean idExists(String id) {
        return indexOfId(id) >= 0;
    }

    String newId() {
        String id;
        do {
            id = "ar-" + UUID.randomUUID().toString();
        } while (idExists(id));
        return id;
    }

    /** Serialize persisted rules; stable ids are part of the saved format. */
    String toJson() {
        JSONArray a = new JSONArray();
        for (Rule r : rules) {
            if (r == null || r.sel == null || r.sel.trim().isEmpty()) continue;
            try {
                JSONObject o = new JSONObject();
                o.put("id", r.id);
                o.put("sel", r.sel);
                o.put("scope", r.scope == null ? "*" : r.scope);
                o.put("enabled", r.enabled);
                a.put(o);
            } catch (Exception ignored) {}
        }
        return a.toString();
    }

    /**
     * Load from saved JSON, falling back to the old newline selector list.
     * Missing/duplicate ids are generated; returns true when persistence should be rewritten.
     */
    boolean load(String json, String legacySel) {
        rules.clear();
        boolean migrated = false;
        Set<String> seenIds = new HashSet<>();
        try {
            if (json != null && !json.trim().isEmpty()) {
                JSONArray a = new JSONArray(json);
                for (int i = 0; i < a.length(); i++) {
                    JSONObject o = a.optJSONObject(i);
                    if (o == null) continue;
                    String sel = o.optString("sel", "").trim();
                    if (sel.isEmpty()) continue;
                    String id = o.optString("id", "").trim();
                    if (id.isEmpty() || !seenIds.add(id)) {
                        id = newId();
                        seenIds.add(id);
                        migrated = true;
                    }
                    rules.add(new Rule(id, sel, normalizeScope(o.optString("scope", "*")), o.optBoolean("enabled", true)));
                }
            }
        } catch (Exception ignored) {}
        if (rules.isEmpty() && legacySel != null) {
            for (String line : legacySel.split("\n")) {
                String t = line.trim();
                if (!t.isEmpty()) {
                    rules.add(new Rule(newId(), t, "*", true));
                    migrated = true;
                }
            }
        }
        return migrated;
    }

    /** Add or update a rule; same selector+scope updates the existing rule and keeps its id. */
    Rule add(String sel, String scope, boolean enabled) {
        return add(sel, scope, enabled, null);
    }

    Rule add(String sel, String scope, boolean enabled, String preferredId) {
        String x = normalizeSelector(sel);
        if (x.isEmpty()) return null;
        String sc = normalizeScope(scope);
        for (Rule r : rules) {
            if (r != null && x.equals(r.sel) && sc.equals(r.scope)) {
                r.enabled = enabled;
                return r;
            }
        }
        String id = preferredId == null ? "" : preferredId.trim();
        if (id.isEmpty() || idExists(id)) id = newId();
        Rule added = new Rule(id, x, sc, enabled);
        rules.add(added);
        return added;
    }

    List<Rule> effective(boolean adBlock, boolean paused, String host) {
        List<Rule> out = new ArrayList<>();
        if (!adBlock || paused) return out;
        for (Rule r : rules) {
            if (r == null || r.id == null || r.id.isEmpty()) continue;
            if (!r.enabled || r.sel == null || r.sel.trim().isEmpty()) continue;
            if (!scopeMatches(r.scope, host)) continue;
            out.add(r);
        }
        return out;
    }

    static String normalizeSelector(String sel) {
        String x = sel == null ? "" : sel.trim();
        if (x.startsWith("@css:")) x = x.substring(5).trim();
        return x;
    }

    static String normalizeScope(String raw) {
        String s = raw == null ? "" : raw.trim().toLowerCase(Locale.US);
        if (s.isEmpty() || "all".equals(s) || "全部".equals(s) || "全部网站".equals(s)) return "*";
        if (s.startsWith("http://") || s.startsWith("https://")) {
            try { s = new URL(s).getHost().toLowerCase(Locale.US); } catch (Exception ignored) {}
        }
        while (s.startsWith(".")) s = s.substring(1);
        return s.isEmpty() ? "*" : s;
    }

    static boolean scopeMatches(String scope, String host) {
        String s = scope == null ? "" : scope.trim().toLowerCase(Locale.US);
        if (s.isEmpty() || "*".equals(s) || "all".equals(s)) return true;
        String h = host == null ? "" : host.trim().toLowerCase(Locale.US);
        if (h.isEmpty()) return false;
        if (s.startsWith("*.")) s = s.substring(2);
        if (s.startsWith(".")) s = s.substring(1);
        return h.equals(s) || h.endsWith("." + s);
    }

    static String categoryOf(Rule r, String host) {
        if (r == null) return "other";
        if ("*".equals(r.scope)) return "all";
        if (host != null && !host.isEmpty() && scopeMatches(r.scope, host)) return "here";
        return "other";
    }

    JSONObject exportObject(List<String> keep) {
        JSONObject root = new JSONObject();
        try {
            JSONArray arr = new JSONArray();
            for (Rule r : rules) {
                if (r == null) continue;
                JSONObject o = new JSONObject();
                o.put("id", r.id);
                o.put("sel", r.sel);
                o.put("scope", r.scope);
                o.put("enabled", r.enabled);
                arr.put(o);
            }
            root.put("rules", arr);
            root.put("keep", new JSONArray(keep == null ? new ArrayList<String>() : keep));
        } catch (Exception ignored) {}
        return root;
    }

    /**
     * Import either a bare rules array or an export object ({rules, keep}).
     * Returns the number of valid rule entries processed; keep selectors are merged into keepOut.
     */
    int importJson(String text, List<String> keepOut) throws Exception {
        String t = text == null ? "" : text.trim();
        JSONArray arr = null;
        JSONArray keep = null;
        if (t.startsWith("[")) {
            arr = new JSONArray(t);
        } else {
            JSONObject root = new JSONObject(t);
            arr = root.optJSONArray("rules");
            keep = root.optJSONArray("keep");
        }
        int n = 0;
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                String sel = o.optString("sel", "").trim();
                if (sel.isEmpty()) continue;
                add(sel, o.optString("scope", "*"), o.optBoolean("enabled", true), o.optString("id", ""));
                n++;
            }
        }
        if (keep != null && keepOut != null) {
            for (int i = 0; i < keep.length(); i++) {
                String v = keep.optString(i, "").trim();
                if (!v.isEmpty() && !keepOut.contains(v)) keepOut.add(v);
            }
        }
        return n;
    }
}
