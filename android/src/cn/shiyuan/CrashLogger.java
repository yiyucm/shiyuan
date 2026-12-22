package cn.shiyuan;

import android.content.Context;
import android.util.Log;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * 拾源启动崩溃诊断。
 *
 * 用法：
 *   CrashLogger.install(this);          // 在 onCreate 最开始调用一次
 *   CrashLogger.writeCrash(thread, t);  // 主动记录（如 onCreate 被 catch 住）
 *   CrashLogger.hasCrash()/readCrash()/clearCrash()  // 下次启动时展示/清理
 *
 * 只使用 Android API 24 及以下的接口，不依赖 AndroidX，不申请权限。
 */
public final class CrashLogger {
    private static final String TAG = "ShiYuan";
    private static final String FILE_NAME = "crash-last.txt";
    private static final String CHARSET = "UTF-8";

    private static volatile File crashFile;
    private static volatile boolean installed;
    private static volatile Thread.UncaughtExceptionHandler previousHandler;

    private CrashLogger() {}

    /** 安装默认未捕获异常处理器；重复调用无副作用。 */
    public static synchronized void install(Context context) {
        if (installed) return;
        try {
            if (context == null) return;
            Context app = context.getApplicationContext();
            if (app == null) app = context;
            File dir = null;
            try { dir = app.getExternalFilesDir(null); } catch (Throwable ignored) {}
            if (dir == null) {
                try { dir = app.getFilesDir(); } catch (Throwable ignored) {}
            }
            if (dir != null) crashFile = new File(dir, FILE_NAME);

            previousHandler = Thread.getDefaultUncaughtExceptionHandler();
            Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
                @Override
                public void uncaughtException(Thread thread, Throwable error) {
                    try {
                        Log.e(TAG, "未捕获异常 thread=" + (thread == null ? "?" : thread.getName()), error);
                    } catch (Throwable ignored) {}
                    try {
                        writeCrash(thread, error);
                    } catch (Throwable ignored) {}
                    Thread.UncaughtExceptionHandler previous = previousHandler;
                    if (previous != null) {
                        previous.uncaughtException(thread, error);
                        return;
                    }
                    try { android.os.Process.killProcess(android.os.Process.myPid()); } catch (Throwable ignored) {}
                    System.exit(10);
                }
            });
            installed = true;
        } catch (Throwable t) {
            try { Log.e(TAG, "CrashLogger 初始化失败", t); } catch (Throwable ignored) {}
        }
    }

    /** 把异常格式化成可读堆栈；maxLines <= 0 表示不截断。 */
    public static String format(Throwable error, int maxLines) {
        if (error == null) return "(无异常信息)";
        StringWriter sw = new StringWriter();
        PrintWriter pw = new PrintWriter(sw);
        try {
            error.printStackTrace(pw);
        } finally {
            pw.flush();
            pw.close();
        }
        String full = sw.toString();
        if (maxLines <= 0) return full;
        String[] lines = full.split("\\r?\\n");
        if (lines.length <= maxLines) return full;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < maxLines; i++) {
            if (i > 0) sb.append('\n');
            sb.append(lines[i]);
        }
        sb.append("\n…（堆栈还有 ").append(lines.length - maxLines).append(" 行）");
        return sb.toString();
    }

    /** 记录异常到 crash-last.txt，返回写入的文件（失败时返回 null）。 */
    public static File writeCrash(Thread thread, Throwable error) {
        File file = crashFile;
        if (file == null) return null;
        try {
            StringBuilder sb = new StringBuilder();
            sb.append("时间: ");
            try {
                sb.append(new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(new Date()));
            } catch (Throwable ignored) {
                sb.append("?");
            }
            sb.append('\n');
            sb.append("线程: ").append(thread == null ? "?" : thread.getName()).append('\n');
            sb.append("异常: ").append(error == null ? "?" : error.getClass().getName()).append('\n');
            sb.append("消息: ").append(error == null ? "?" : String.valueOf(error.getMessage())).append('\n');
            sb.append('\n');
            sb.append(format(error, 0));
            byte[] data = sb.toString().getBytes(CHARSET);
            File parent = file.getParentFile();
            if (parent != null) parent.mkdirs();
            FileOutputStream out = new FileOutputStream(file, false);
            try {
                out.write(data);
                out.flush();
            } finally {
                out.close();
            }
            return file;
        } catch (Throwable t) {
            try { Log.e(TAG, "写入崩溃记录失败", t); } catch (Throwable ignored) {}
            return null;
        }
    }

    public static boolean hasCrash() {
        File file = crashFile;
        try {
            return file != null && file.isFile() && file.length() > 0;
        } catch (Throwable t) {
            return false;
        }
    }

    public static String readCrash() {
        File file = crashFile;
        if (file == null) return "";
        try {
            if (!file.isFile()) return "";
            FileInputStream in = new FileInputStream(file);
            try {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                return new String(out.toByteArray(), CHARSET);
            } finally {
                in.close();
            }
        } catch (Throwable t) {
            return "";
        }
    }

    public static void clearCrash() {
        File file = crashFile;
        if (file == null) return;
        try {
            if (file.exists()) file.delete();
        } catch (Throwable ignored) {}
    }

    public static String crashPath() {
        File file = crashFile;
        if (file == null) return "(无法获取文件路径)";
        try {
            return file.getAbsolutePath();
        } catch (Throwable t) {
            return "(无法获取文件路径)";
        }
    }
}
