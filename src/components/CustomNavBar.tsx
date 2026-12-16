import { API_BASE_URL, getCurrentUser } from "@/config/api";
import { Ionicons } from "@expo/vector-icons";
import {
  PlatformPressable,
  Text,
  useLinkBuilder,
  useTheme,
} from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
const CustomNavBar = ({ state, descriptors, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { buildHref } = useLinkBuilder();
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  useEffect(() => {
    const fetchUnread = () => {
      const user = getCurrentUser();
      if (!user?.id) {
        setUnreadChatCount(0);
        return;
      }
      fetch(`${API_BASE_URL}/api/messages/unread-count/${user.id}`)
        .then((res) => res.json())
        .then((data) => {
          if (typeof data?.unreadCount === "number") {
            setUnreadChatCount(data.unreadCount);
          }
        })
        .catch(() => {});
    };

    fetchUnread();
    const timer = setInterval(fetchUnread, 5000);
    return () => clearInterval(timer);
  }, [state.index]);
  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route: any, index: number) => {
        console.log("route:", route);
        const { options } = descriptors[route.key];
        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;

        const isFocused = state.index === index;
        const onPress = () => {
          const event = navigation.emit({
            type: "tabPress",
            target: route.key,
            canPreventDefault: true,
            data: {
              behavior: {
                scrollToTop:
                  isFocused &&
                  options.tabBarRepeatedPressBehavior?.scrollToTop !== false,
                popToTop:
                  isFocused &&
                  options.tabBarRepeatedPressBehavior?.popToTop !== false,
              },
            },
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({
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
            <Text style={{ color: isFocused ? 'black' : '#8e8e93' }}>
              {label as string}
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
        return (
          <View style={{ position: "relative" }}>
            <Ionicons name={isFocused ? "chatbubble" : "chatbubble-outline"} size={25} color={color} />
            {unreadChatCount > 0 && (
              <View style={styles.chatBadge}>
                <Text style={styles.chatBadgeText}>
                  {unreadChatCount > 99 ? "99+" : unreadChatCount}
                </Text>
              </View>
            )}
          </View>
        );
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
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 25,
  },
  chatBadge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: "#ef4444",
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  chatBadgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
  },
});
export default CustomNavBar;
