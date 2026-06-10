import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/src/components/Button";
import { Toast } from "@/src/components/Toast";
import { api } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { storage } from "@/src/utils/storage";

export default function Login() {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState<"customer" | "worker">("customer");

  useEffect(() => {
    (async () => {
      const r = await storage.getItem<string>("hm_role_intent", "customer");
      setRole((r as any) || "customer");
    })();
  }, []);

  const submit = async () => {
    setError("");
    const clean = mobile.replace(/\D/g, "");
    if (clean.length !== 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }
    setLoading(true);
    try {
      await api.sendOTP("+91" + clean, role);
      router.push({ pathname: "/verify", params: { mobile: "+91" + clean } });
    } catch (e: any) {
      setError(e.message || "Could not send OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.wrap} edges={["top", "bottom"]}>
      <KeyboardAwareScrollView contentContainerStyle={styles.scroll} bottomOffset={32}>
        <TouchableOpacity testID="back-button" onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>

        <Text style={styles.title}>Enter mobile{"\n"}to continue</Text>
        <Text style={styles.subtitle}>
          We&apos;ll send a one-time code to verify your number.
        </Text>

        <View style={styles.inputWrap}>
          <Text style={styles.cc}>+91</Text>
          <View style={styles.sep} />
          <TextInput
            testID="login-mobile-input"
            value={mobile}
            onChangeText={(t) => setMobile(t.replace(/\D/g, "").slice(0, 10))}
            placeholder="98765 43210"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            keyboardType="number-pad"
            maxLength={10}
            autoFocus
          />
        </View>

        <View style={styles.roleRow}>
          <Text style={styles.roleHint}>Signing in as</Text>
          <View style={styles.rolePill}>
            <Ionicons
              name={role === "worker" ? "construct" : "person"}
              size={13}
              color={colors.brand}
            />
            <Text style={styles.rolePillTxt}>
              {role === "worker" ? "Worker" : "Customer"}
            </Text>
          </View>
        </View>

        {error ? <Toast type="error" message={error} /> : null}

        <View style={{ marginTop: spacing.xl }}>
          <Button
            testID="login-send-otp-button"
            label="Send OTP"
            icon="paper-plane"
            onPress={submit}
            loading={loading}
          />
        </View>

        <Text style={styles.help} testID="otp-hint">
          Demo mode: any 6-digit code or `123456` works.
        </Text>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.xl, paddingBottom: spacing.xxl, flexGrow: 1 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  title: { fontSize: 26, fontWeight: "800", color: colors.text, lineHeight: 32 },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
  },
  cc: { fontSize: 16, fontWeight: "700", color: colors.text },
  sep: { width: 1, height: 22, backgroundColor: colors.border, marginHorizontal: spacing.md },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 14, fontWeight: "600" },
  roleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lg,
  },
  roleHint: { color: colors.textMuted, fontSize: 13 },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.brandLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  rolePillTxt: { color: colors.brandDark, fontWeight: "700", fontSize: 12 },
  help: { textAlign: "center", color: colors.textFaint, marginTop: spacing.lg, fontSize: 12 },
});
