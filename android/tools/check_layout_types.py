#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查 MainActivity 里 findViewById(id) 赋值的字段类型与 layout XML 标签是否兼容。

启动闪退曾因为 panelContainer XML 是 FrameLayout、Java 字段写成 LinearLayout，
findViewById 泛型强转在 onCreate 抛 ClassCastException。
用法：python3 android/tools/check_layout_types.py
"""
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

HERE = pathlib.Path(__file__).resolve()
ANDROID_DIR = HERE.parent.parent
JAVA = ANDROID_DIR / "src/cn/shiyuan/MainActivity.java"
LAYOUT = ANDROID_DIR / "res/layout/activity_main.xml"

KNOWN_VIEWS = {
    "View", "ViewGroup", "LinearLayout", "FrameLayout", "ScrollView", "HorizontalScrollView",
    "TextView", "Button", "EditText", "CheckBox", "Switch", "Spinner", "ProgressBar",
    "ImageView", "WebView", "LinearLayoutCompat", "ConstraintLayout",
}
# 子类型 -> 允许的父类型
PARENTS = {
    "Button": {"TextView", "View"},
    "CheckBox": {"Button", "TextView", "View"},
    "Switch": {"Button", "TextView", "View"},
    "EditText": {"TextView", "View"},
    "Spinner": {"View"},
    "ProgressBar": {"View"},
    "WebView": {"ViewGroup", "View"},
    "ScrollView": {"ViewGroup", "View"},
    "LinearLayout": {"ViewGroup", "View"},
    "FrameLayout": {"ViewGroup", "View"},
    "TextView": {"View"},
}

def xml_ids():
    root = ET.parse(LAYOUT).getroot()
    out = {}
    ns = "{http://schemas.android.com/apk/res/android}"
    for el in root.iter():
        raw = el.get(ns + "id")
        if raw:
            out[raw.split("/")[-1]] = el.tag
    return out

def java_fields():
    text = JAVA.read_text(encoding="utf-8")
    fields = {}
    for m in re.finditer(r"private\s+([A-Z][A-Za-z0-9_]*)\s+([^;]+);", text):
        typ, rest = m.group(1), m.group(2)
        if typ not in KNOWN_VIEWS:
            continue
        for part in rest.split(","):
            name = part.strip().split("=")[0].strip()
            if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", name):
                fields[name] = typ
    return fields, text

def main():
    ids = xml_ids()
    fields, text = java_fields()
    errors = []
    for m in re.finditer(r"\b([A-Za-z_][A-Za-z0-9_]*)\s*=\s*findViewById\(R\.id\.([A-Za-z0-9_]+)\)", text):
        field, rid = m.group(1), m.group(2)
        typ = fields.get(field)
        tag = ids.get(rid)
        if typ is None:
            continue
        if tag is None:
            errors.append(f"findViewById 字段 {field}: 布局里没有 id {rid}")
            continue
        allowed = {typ}
        if typ in ("View", "ViewGroup"):
            continue
        allowed |= PARENTS.get(typ, set())
        if tag not in allowed:
            errors.append(f"字段 {field} 声明为 {typ}，但 R.id.{rid} 在布局里是 {tag}（强转会 ClassCastException）")
    if errors:
        print("布局类型检查失败：", file=sys.stderr)
        for e in errors:
            print(" - " + e, file=sys.stderr)
        return 1
    print(f"布局类型检查通过：{len(fields)} 个字段，{len(ids)} 个 id")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
