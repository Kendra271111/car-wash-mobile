import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import authController from "../../controllers/authController";
import { setUser as saveAuth } from "@/api/api";

const bgImages = [
  require("../../assets/images/bg/manwashingacar.jpeg"),
  require("../../assets/images/bg/manwashingcar2.jpeg"),
  require("../../assets/images/bg/manwashingcar3.jpeg"),
  require("../../assets/images/bg/manwashingcar4.jpeg"),
  require("../../assets/images/bg/manwashingcar5.jpeg"),
];

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentBg, setCurrentBg] = useState(0);

  const opacityValues = useRef(
    bgImages.map((_, index) => new Animated.Value(index === 0 ? 1 : 0))
  ).current;

  const { setUser } = useAuth();

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBg((prev) => (prev + 1) % bgImages.length);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    opacityValues.forEach((opacity, index) => {
      Animated.timing(opacity, {
        toValue: index === currentBg ? 1 : 0,
        duration: 1000,
        useNativeDriver: true,
      }).start();
    });
  }, [currentBg]);

  const handleSubmit = async () => {
  if (!email.trim() || !password) {
    setError("Please enter your email and password.");
    return;
  }

  setLoading(true);
  setError("");

  try {
    const result = await authController.login(email.trim(), password);
    setUser(result.user); // from useAuth()
    router.replace("/(tabs)");
  } catch (err: any) {
    console.log("LOGIN ERROR:", err?.response?.data || err);
    setError(
      err?.response?.data?.message ||
        err?.message ||
        "Login failed."
    );
  } finally {
    setLoading(false);
  }
};

  return (
    <View className="flex-1 bg-black">
      <View className="absolute inset-0">
        {bgImages.map((image, index) => (
          <Animated.View
            key={index}
            className="absolute inset-0"
            style={{
              opacity: opacityValues[index],
            }}
          >
            <Image
              source={image}
              className="h-full w-full"
              resizeMode="cover"
            />
          </Animated.View>
        ))}
        <View className="absolute inset-0 bg-black/60" />
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-4 py-10"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-md self-center">
            <View className="rounded-2xl border border-white/20 bg-gray-950/95 p-8 shadow-2xl">
              <View className="mb-8 items-center">
                <View className="mb-4 h-14 w-14 items-center justify-center rounded-xl bg-teal-600">
                  <Ionicons
                    name="car"
                    size={30}
                    color="white"
                  />
                </View>

                <Text className="text-center text-3xl font-bold tracking-tight text-white">
                  WASHINGTON
                </Text>

                <Text className="mt-2 text-center text-sm text-gray-400">
                  Car Wash Management System
                </Text>
              </View>

              {error !== "" && (
                <View className="mb-6 flex-row items-center rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                  <Ionicons
                    name="alert-circle"
                    size={20}
                    color="#f87171"
                  />

                  <Text className="ml-3 flex-1 text-sm text-red-400">
                    {error}
                  </Text>
                </View>
              )}

              <View className="mb-5">
                <Text className="mb-2 text-sm font-semibold text-gray-300">
                  Email
                </Text>

                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor="#9ca3af"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  className="rounded-xl border border-gray-700 bg-gray-800 px-4 py-3 text-base text-white"
                />
              </View>

              <View className="mb-5">
                <Text className="mb-2 text-sm font-semibold text-gray-300">
                  Password
                </Text>

                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Insert your password here"
                  placeholderTextColor="#9ca3af"
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  className="rounded-xl border border-gray-700 bg-gray-800 px-4 py-3 text-base text-white"
                />
              </View>


              <Pressable
                onPress={handleSubmit}
                disabled={loading}
                className={`items-center rounded-xl py-3 ${
                  loading ? "bg-indigo-400" : "bg-indigo-500"
                }`}
              >
                {loading ? (
                  <View className="flex-row items-center">
                    <ActivityIndicator
                      size="small"
                      color="white"
                    />

                    <Text className="ml-2 text-base font-semibold text-white">
                      Signing in...
                    </Text>
                  </View>
                ) : (
                  <Text className="text-base font-semibold text-white">
                    Sign in
                  </Text>
                )}
              </Pressable>
            </View>

            <View className="mt-6 flex-row justify-center gap-2">
              {bgImages.map((_, index) => (
                <Pressable
                  key={index}
                  onPress={() => setCurrentBg(index)}
                  className={`h-2 rounded-full ${
                    index === currentBg
                      ? "w-6 bg-white"
                      : "w-2 bg-white/50"
                  }`}
                  accessibilityLabel={`Slide ${index + 1}`}
                />
              ))}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}