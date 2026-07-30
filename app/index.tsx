import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import Constants from "expo-constants";
import * as FileSystem from "expo-file-system/legacy";
import * as Font from "expo-font";
import { StatusBar } from "expo-status-bar";
import { initializeApp } from "firebase/app";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Svg } from "react-native-svg";
import { z } from "zod";

// Keep these requires static and Expo Go–safe. Native-only packages (RN Firebase,
// Google Sign-In, etc.) are NOT required here — they crash Expo Go even inside try/catch.
import "expo";
import "expo-router";
import "expo-image";
import "expo-linear-gradient";
import "expo-blur";
import "expo-haptics";
import "expo-linking";
import "expo-web-browser";
import "react-native-screens";
import "react-native-webview";
import "@tanstack/react-query";
import "i18next";
import "fflate";
import "zod";

type CheckStatus = "pending" | "pass" | "fail" | "warn";

type CheckResult = {
  id: string;
  label: string;
  detail?: string;
  status: CheckStatus;
};

async function runChecks(): Promise<CheckResult[]> {
  const results: CheckResult[] = [];

  results.push({
    id: "platform",
    label: "Runtime platform",
    detail: `${Platform.OS} ${String(Platform.Version)} · ${
      // @ts-expect-error RN exposes this at runtime
      global.HermesInternal ? "Hermes" : "JSC"
    }`,
    status: "pass",
  });

  results.push({
    id: "expo-sdk",
    label: "Expo Constants / SDK",
    detail: `SDK ${Constants.expoConfig?.sdkVersion ?? "unknown"} · app ${Constants.expoConfig?.name ?? "n/a"}`,
    status: Constants.expoConfig ? "pass" : "fail",
  });

  results.push({
    id: "new-arch",
    label: "New Architecture flag",
    detail: Constants.expoConfig?.newArchEnabled
      ? "newArchEnabled = true (matches production app config)"
      : "newArchEnabled is not true",
    status: Constants.expoConfig?.newArchEnabled ? "pass" : "warn",
  });

  results.push({
    id: "deps-install",
    label: "JS dependency stack loaded",
    detail:
      "Expo Router, Reanimated, Gesture Handler, SVG, Query, Firebase JS, i18next, zod and related packages imported successfully",
    status: "pass",
  });

  results.push({
    id: "native-note",
    label: "Native-only packages (info)",
    detail:
      "RN Firebase, Google Sign-In, Voice, Volume Manager, Speech Recognition, RevenueCat need a development build / the real app — not Expo Go. npm install already pulled them into node_modules.",
    status: "warn",
  });

  try {
    const key = "__env_check__";
    await AsyncStorage.setItem(key, "ok");
    const value = await AsyncStorage.getItem(key);
    await AsyncStorage.removeItem(key);
    results.push({
      id: "async-storage",
      label: "AsyncStorage read/write",
      detail: value === "ok" ? "Write + read + delete succeeded" : "Unexpected value",
      status: value === "ok" ? "pass" : "fail",
    });
  } catch (error) {
    results.push({
      id: "async-storage",
      label: "AsyncStorage read/write",
      detail: (error as Error).message,
      status: "fail",
    });
  }

  try {
    const state = await NetInfo.fetch();
    results.push({
      id: "netinfo",
      label: "NetInfo",
      detail: `type=${state.type} connected=${String(state.isConnected)}`,
      status: "pass",
    });
  } catch (error) {
    results.push({
      id: "netinfo",
      label: "NetInfo",
      detail: (error as Error).message,
      status: "fail",
    });
  }

  try {
    const dir = FileSystem.cacheDirectory;
    if (!dir) {
      results.push({
        id: "filesystem",
        label: "expo-file-system",
        detail: "cacheDirectory is null",
        status: "fail",
      });
    } else {
      const path = `${dir}env-check.txt`;
      await FileSystem.writeAsStringAsync(path, "env-check");
      const content = await FileSystem.readAsStringAsync(path);
      await FileSystem.deleteAsync(path, { idempotent: true });
      results.push({
        id: "filesystem",
        label: "expo-file-system",
        detail: content === "env-check" ? "Cache read/write succeeded" : "Unexpected content",
        status: content === "env-check" ? "pass" : "fail",
      });
    }
  } catch (error) {
    results.push({
      id: "filesystem",
      label: "expo-file-system",
      detail: (error as Error).message,
      status: "fail",
    });
  }

  try {
    const loaded = await Font.isLoaded("System");
    results.push({
      id: "fonts",
      label: "expo-font API",
      detail: `Font.isLoaded available (System loaded=${String(loaded)})`,
      status: "pass",
    });
  } catch (error) {
    results.push({
      id: "fonts",
      label: "expo-font API",
      detail: (error as Error).message,
      status: "fail",
    });
  }

  results.push({
    id: "reanimated",
    label: "react-native-reanimated",
    detail: typeof Animated.View === "function" ? "Animated.View available" : "Animated.View missing",
    status: typeof Animated.View === "function" ? "pass" : "fail",
  });

  results.push({
    id: "gesture-handler",
    label: "react-native-gesture-handler",
    detail: GestureHandlerRootView ? "Root view available" : "Root view missing",
    status: GestureHandlerRootView ? "pass" : "fail",
  });

  results.push({
    id: "svg",
    label: "react-native-svg",
    detail: Svg ? "Svg component available" : "Svg missing",
    status: Svg ? "pass" : "fail",
  });

  try {
    const parsed = z.object({ ok: z.literal(true) }).parse({ ok: true });
    results.push({
      id: "zod",
      label: "zod",
      detail: parsed.ok ? "Schema parse succeeded" : "Unexpected parse",
      status: parsed.ok ? "pass" : "fail",
    });
  } catch (error) {
    results.push({
      id: "zod",
      label: "zod",
      detail: (error as Error).message,
      status: "fail",
    });
  }

  results.push({
    id: "firebase-js",
    label: "firebase JS SDK",
    detail: typeof initializeApp === "function" ? "initializeApp available" : "initializeApp missing",
    status: typeof initializeApp === "function" ? "pass" : "fail",
  });

  return results;
}

function StatusDot({ status }: { status: CheckStatus }) {
  const color =
    status === "pass"
      ? "#16a34a"
      : status === "fail"
        ? "#dc2626"
        : status === "warn"
          ? "#d97706"
          : "#94a3b8";
  const symbol =
    status === "pass" ? "✓" : status === "fail" ? "✕" : status === "warn" ? "!" : "·";

  return (
    <View style={[styles.dot, { backgroundColor: color }]}>
      <Text style={styles.dotText}>{symbol}</Text>
    </View>
  );
}

export default function EnvironmentDashboard() {
  const insets = useSafeAreaInsets();
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async () => {
    setRunning(true);
    setError(null);
    try {
      const next = await runChecks();
      setChecks(next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(false);
    }
  }, []);

  useEffect(() => {
    execute();
  }, [execute]);

  const summary = useMemo(() => {
    const pass = checks.filter((c) => c.status === "pass").length;
    const fail = checks.filter((c) => c.status === "fail").length;
    const warn = checks.filter((c) => c.status === "warn").length;
    return { pass, fail, warn, total: checks.length };
  }, [checks]);

  const ready = !running && summary.fail === 0 && summary.total > 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.kicker}>TEST REPOSITORY</Text>
        <Text style={styles.title}>Environment Check</Text>
        <Text style={styles.subtitle}>
          This is not the product app. It verifies that your machine can install the same dependency
          stack and run Expo / React Native. Critical checks green = ready for the real repository
          after purchase.
        </Text>

        <View style={[styles.banner, ready ? styles.bannerPass : styles.bannerNeutral]}>
          {running ? (
            <View style={styles.bannerRow}>
              <ActivityIndicator color="#0f172a" />
              <Text style={styles.bannerText}>Running checks…</Text>
            </View>
          ) : (
            <Text style={styles.bannerText}>
              {ready
                ? `Ready · ${summary.pass}/${summary.total} passed${
                    summary.warn ? ` · ${summary.warn} info` : ""
                  }`
                : `${summary.pass} passed · ${summary.fail} failed · ${summary.warn} info`}
            </Text>
          )}
        </View>

        <Pressable style={styles.button} onPress={execute} disabled={running}>
          <Text style={styles.buttonText}>{running ? "Checking…" : "Re-run checks"}</Text>
        </Pressable>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.list}>
          {checks.map((check) => (
            <View key={check.id} style={styles.row}>
              <StatusDot status={check.status} />
              <View style={styles.rowBody}>
                <Text style={styles.rowLabel}>{check.label}</Text>
                {check.detail ? <Text style={styles.rowDetail}>{check.detail}</Text> : null}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.footerBox}>
          <Text style={styles.footerTitle}>Also run on your machine</Text>
          <Text style={styles.footerText}>
            npm run check:env{"\n\n"}
            Verifies Node, Xcode / iOS Simulator, CocoaPods, Android SDK, adb, and Java.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 14,
  },
  kicker: {
    fontSize: 12,
    letterSpacing: 1.4,
    fontWeight: "700",
    color: "#64748b",
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#0f172a",
    marginTop: -4,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: "#475569",
  },
  banner: {
    borderRadius: 14,
    padding: 16,
  },
  bannerPass: {
    backgroundColor: "#dcfce7",
  },
  bannerNeutral: {
    backgroundColor: "#e2e8f0",
  },
  bannerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  bannerText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },
  button: {
    alignSelf: "flex-start",
    backgroundColor: "#0f172a",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  error: {
    color: "#dc2626",
    fontSize: 14,
  },
  list: {
    gap: 10,
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  dotText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },
  rowDetail: {
    fontSize: 13,
    lineHeight: 18,
    color: "#64748b",
  },
  footerBox: {
    marginTop: 8,
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    gap: 8,
  },
  footerTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1e3a8a",
  },
  footerText: {
    fontSize: 13,
    lineHeight: 20,
    color: "#1e40af",
  },
});
