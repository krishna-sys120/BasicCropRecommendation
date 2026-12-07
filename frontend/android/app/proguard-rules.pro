# Project-specific R8 / ProGuard rules.
#
# Release builds currently set `minifyEnabled false` in app/build.gradle, so these rules
# only take effect once that is turned back on. When it is, this file is where any keep
# rule this app needs goes. Capacitor's JavaScript bridge needs none:
#
# - The methods JavaScript calls live on MessageHandler (postMessage) and on the cookie
#   and HTTP interfaces. Each is annotated @android.webkit.JavascriptInterface, and the
#   default config this build already passes to R8 (proguard-android-optimize.txt)
#   contains `-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }`,
#   so their names survive shrinking and obfuscation. The class itself may be renamed,
#   which is harmless: it is registered through addJavascriptInterface(instance, name).
# - @capacitor/android ships consumer rules
#   (node_modules/@capacitor/android/capacitor/proguard-rules.pro, wired up with
#   consumerProguardFiles). They keep public classes extending com.getcapacitor.Plugin,
#   their @PluginMethod / callback methods, and the Capacitor annotation types, because
#   PluginHandle reads those annotations reflectively. The Cordova compatibility module
#   keeps org.apache.cordova subclasses the same way.
#
# Add a rule here only for a bridge class of your own that JavaScript or reflection
# looks up by name, e.g.:
# -keepclassmembers class com.cropsense.app.MyJsBridge {
#   @android.webkit.JavascriptInterface <methods>;
# }

# Uncomment to keep readable stack traces in release builds. R8 renames classes, so
# crash reports need the mapping file from the release build alongside these attributes.
#-keepattributes SourceFile,LineNumberTable
#-renamesourcefileattribute SourceFile
