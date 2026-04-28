import { Feather, FontAwesome5, Ionicons } from "@expo/vector-icons";
import React from "react";
import { View, ViewStyle } from "react-native";

import { typeColors } from "@/constants/colors";
import { ScheduleType } from "@/lib/types";

interface Props {
  type: ScheduleType;
  size?: number;
  style?: ViewStyle;
}

export function TypeIcon({ type, size = 44, style }: Props) {
  const color = typeColors[type];
  const iconSize = Math.round(size * 0.5);

  let icon: React.ReactNode;
  if (type === "whatsapp") {
    icon = <FontAwesome5 name="whatsapp" size={iconSize} color="#FFFFFF" />;
  } else if (type === "sms") {
    icon = <Ionicons name="chatbubble" size={iconSize} color="#FFFFFF" />;
  } else if (type === "call") {
    icon = <Ionicons name="call" size={iconSize} color="#FFFFFF" />;
  } else if (type === "email") {
    icon = <Ionicons name="mail" size={iconSize} color="#FFFFFF" />;
  } else {
    icon = <Feather name="bell" size={iconSize} color="#FFFFFF" />;
  }

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 4,
          backgroundColor: color,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      {icon}
    </View>
  );
}
