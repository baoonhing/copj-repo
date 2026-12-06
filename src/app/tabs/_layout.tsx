import CustomNavBar from "@/components/CustomNavBar";
import { Tabs } from "expo-router/js-tabs";
import { StatusBar } from "expo-status-bar";

export default function TabsLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Tabs
        tabBar={(props) => <CustomNavBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: "#fff" },
        }}
      >
        <Tabs.Screen name="homepage" options={{ title: "" }} />
        <Tabs.Screen name="chat" options={{ title: "" }} />
        <Tabs.Screen name="feedback" options={{ title: "" }} />
        <Tabs.Screen name="money" options={{ title: "" }} />
        <Tabs.Screen name="account" options={{ title: "" }} />
      </Tabs>
    </>
  );
}
