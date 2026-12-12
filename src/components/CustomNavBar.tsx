import { Ionicons } from "@expo/vector-icons";
import {
  PlatformPressable,
  Text,
  useLinkBuilder,
  useTheme,
} from "expo-router/react-navigation";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
const CustomNavBar = ({ state, descriptors, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { buildHref } = useLinkBuilder();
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
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 25,
  },
});
export default CustomNavBar;
