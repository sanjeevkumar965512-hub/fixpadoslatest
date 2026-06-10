import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/src/components/Button";
import { Toast } from "@/src/components/Toast";
import { api, setCachedUser, setToken } from "@/src/api";
import { colors, radius, spacing } from "@/src/theme";
import { storage } from "@/src/utils/storage";

const LEN = 6;

export default function Verify() {
  const router = useRouter();
  const { mobile } = useLocalSearchParams<{ mobile: string }>();
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const refs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const setAt = (i: number, v: string) => {
    const ch = v.replace(/\D/g, "").slice(0, 1);
    const next = [...digits];
    next[i] = ch;
    setDigits(next);
    if (ch && i < LEN - 1) refs.current[i + 1]?.focus();
    if (!ch && i > 0) refs.current[i - 1]?.focus();
  };

  const submit = async () => {
    setError("");
    const code = digits.join("");
    if (code.length !== LEN) {
      setError(`Enter the ${LEN}-digit code`);
      return;
    }
    setLoading(true);
    try {
      const role = ((await storage.getItem<string>("hm_role_intent", "customer")) as
        | "customer"
        | "worker") || "customer";
      const res = await api.verifyOTP(mobile, code, role);
      await setToken(res.token);
      await setCachedUser(res.user);
      if (res.user.role === "worker") {
        const status = (res.user as any).kyc_status;
        if (status === "pending" || status === "rejected") {
          router.replace("/worker-onboarding");
        } else {
          router.replace("/(worker)/jobs");
        }
      } else router.replace("/(customer)/home");
    } catch (e: any) {
      setError(e.message || "Verification failed");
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

        <Text style={styles.title}>Verify it&apos;s you</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit code to <Text style={styles.bold}>{mobile}</Text>
        </Text>

        <View style={styles.boxes}>
          {digits.map((d, i) => (
            <TextInput
              key={i}
              testID={`otp-digit-${i}`}
              ref={(r) => {
                refs.current[i] = r;
              }}
              value={d}
              onChangeText={(t) => setAt(i, t)}
              onKeyPress={({ nativeEvent }) => {
                if (nativeEvent.key === "Backspace" && !d && i > 0) {
                  refs.current[i - 1]?.focus();
                }
              }}
              keyboardType="number-pad"
              style={[styles.box, d ? styles.boxFilled : null]}
              maxLength={1}
            />
          ))}
        </View>

        {error ? <Toast type="error" message={error} /> : null}

        <View style={{ marginTop: spacing.xl }}>
          <Button
            testID="verify-otp-button"
            label="Verify & Continue"
            icon="checkmark-circle"
            onPress={submit}
            loading={loading}
          />
        </View>

        <Text style={styles.help}>
          Didn&apos;t get it? <Text style={styles.bold}>Resend in 30s</Text>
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
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: spacing.sm },
  bold: { fontWeight: "700", color: colors.text },

  boxes: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xl + 8,
  },
  box: {
    width: 48,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    textAlign: "center",
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
  },
  boxFilled: { borderColor: colors.brand, backgroundColor: colors.brandLight },

  help: { textAlign: "center", marginTop: spacing.lg, color: colors.textMuted, fontSize: 13 },
});
