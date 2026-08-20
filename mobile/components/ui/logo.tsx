import { View, Text } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

export function Logo() {
  return (
    <View className="flex-row items-center gap-2.5">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-teal-500">
        <MaterialIcons name="local-car-wash" size={22} color="#ffffff" />
      </View>

      <View>
        <Text className="text-base font-bold tracking-wide text-white">
          WASHINGTON
        </Text>
        <Text className="text-[10px] font-medium tracking-widest text-slate-400">
          CAR WASH
        </Text>
      </View>
    </View>
  );
}