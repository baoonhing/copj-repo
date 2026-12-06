import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import {
  PlatformPressable,
  Text,
  useLinkBuilder,
} from "expo-router/react-navigation";
import { StyleSheet, View } from "react-native";

const CustomNavBar = ({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) => {
  const { buildHref } = useLinkBuilder();
  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          typeof options.tabBarLabel === "string"
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;

        const isFocused = state.index === index;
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
          <PlatformPressable
            key={route.key}
            href={buildHref(route.name, route.params)}
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarButtonTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            style={styles.tab}
          >
            {getIcon(route.name, isFocused)}
            <Text style={{ color: isFocused ? "black" : "#8e8e93" }}>
              {label}
            </Text>
          </PlatformPressable>
        );
      })}
    </View>
  );

  function getIcon(routename: string, isFocused: boolean) {
    const color = isFocused ? "black" : "#8e8e93"; // Đen khi active, xám khi inactive
    switch (routename) {
      case "homepage":
        return <Ionicons name={isFocused ? "home" : "home-outline"} size={25} color={color} />;
      case "chat":
        return <Ionicons name={isFocused ? "chatbubble" : "chatbubble-outline"} size={25} color={color} />;
      case "feedback":
        return <Ionicons name={isFocused ? "star" : "star-outline"} size={25} color={color} />;
      case "money":
        return <Ionicons name={isFocused ? "wallet" : "wallet-outline"} size={25} color={color} />;
      case "account":
        return <Ionicons name={isFocused ? "person" : "person-outline"} size={25} color={color} />;
    }
  }
};
const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "white",
    alignItems: "center",
    width: "100%",
    justifyContent: "space-around",
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#e5e5ea",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
});
export default CustomNavBar;
