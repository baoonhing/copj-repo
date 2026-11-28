import { Ionicons } from "@expo/vector-icons";
import type { Tabs } from "expo-router";
import { type ComponentProps } from "react";
import { Pressable, StyleSheet, Text, useColorScheme, View } from "react-native";

type ExpoTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

function getIcon(routeName: string, isFocused: boolean, color: string) {
  switch (routeName) {
    case "homepage":
      return <Ionicons name={isFocused ? "home" : "home-outline"} size={22} color={color} />;
    case "chat":
      return <Ionicons name={isFocused ? "chatbubble" : "chatbubble-outline"} size={22} color={color} />;
    case "feedback":
      return <Ionicons name={isFocused ? "star" : "star-outline"} size={22} color={color} />;
    case "money":
      return <Ionicons name={isFocused ? "wallet" : "wallet-outline"} size={22} color={color} />;
    case "account":
      return <Ionicons name={isFocused ? "person" : "person-outline"} size={22} color={color} />;
    default:
      return <Ionicons name={isFocused ? "ellipse" : "ellipse-outline"} size={22} color={color} />;
  }
}

const CustomNavBar = ({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: ExpoTabBarProps) => {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const backgroundColor = isDark ? "#121212" : "#ffffff";
  const activeColor = isDark ? "#ffffff" : "#000000";
  const inactiveColor = "#8e8e93";

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor,
          paddingBottom: Math.max(insets.bottom, 8),
          borderTopColor: isDark ? "#2c2c2e" : "#e5e5ea",
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const color = isFocused ? activeColor : inactiveColor;

        const rawLabel =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;

        const onPress = () => {
          const event = emitter.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({
            type: "tabLongPress",
            target: route.key,
          });
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarButtonTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            style={styles.tab}
          >
            {getIcon(route.name, isFocused, color)}
            {typeof rawLabel === "function" ? (
              rawLabel({
                focused: isFocused,
                color,
                position: "below-icon",
                children: route.name,
              })
            ) : (
              <Text numberOfLines={1} style={[styles.label, { color }]}>
                {String(rawLabel)}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    width: "100%",
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    gap: 2,
  },
  label: {
    fontSize: 11,
  },
});

export default CustomNavBar;