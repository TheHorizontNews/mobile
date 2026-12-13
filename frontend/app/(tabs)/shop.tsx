import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/src/components/Icon";
import { RpgHeader } from "@/src/components/RpgHeader";
import { Button, Empty, IconSlot, PressableScale, SectionTitle, Segmented } from "@/src/components/ui";
import { buy, newRewardDraft, openSheet, useApp, useItem } from "@/src/core/store";
import { usesNativeTabs } from "@/src/navigation";
import { accent, fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function ShopScreen() {
  const st = useStyles();
  const insets = useSafeAreaInsets();
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;
  const { seg } = useLocalSearchParams<{ seg?: string }>();
  const [tab, setTab] = useState<"shop" | "inv">("shop");
  useEffect(() => { if (seg) setTab(seg as "shop" | "inv"); }, [seg]);
  const owned = useApp((s) => s.inventory.filter((i) => i.count > 0).length);
  return (
    <View style={st.screen} testID="shop-screen">
      <RpgHeader />
      <View style={st.segWrap}>
        <Segmented testID="shop-segment" value={tab} onChange={setTab} options={[{ id: "shop", label: "Магазин" }, { id: "inv", label: "Инвентарь", badge: owned }]} />
      </View>
      <ScrollView contentContainerStyle={[st.content, { paddingBottom: bottomChrome + spacing.xl }]} showsVerticalScrollIndicator={false}>
        {tab === "shop" ? <ShopGrid /> : <InventoryList />}
      </ScrollView>
    </View>
  );
}

function ShopGrid() {
  const st = useStyles();
  const { colors: c } = useTheme();
  const inventory = useApp((s) => s.inventory);
  const items = useMemo(() => inventory.filter((i) => !i.hiddenInShop), [inventory]);
  const points = useApp((s) => s.points);
  return (
    <View>
      <SectionTitle eyebrow="ВИТРИНА" title="Магазин отдыха" text="Здесь только покупка. Купленное появляется в Инвентаре." />
      <View style={st.grid}>
        {items.map((item, i) => {
          const can = points >= item.cost;
          return (
            <Animated.View key={item.id} entering={FadeInDown.delay(i * 40).springify()} style={st.cell}>
              <View style={st.shopCard} testID={`shop-item-${item.id}`}>
                <View style={st.shopTop}>
                  <IconSlot icon={item.icon} color={item.color} />
                  <Pressable testID={`shop-edit-${item.id}`} hitSlop={10} accessibilityLabel="Редактировать" onPress={() => openSheet({ type: "rewardEditor", item })} style={st.edit}>
                    <Icon name="edit" size={16} color={c.muted} />
                  </Pressable>
                </View>
                <Text style={st.shopTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={st.shopDesc} numberOfLines={2}>{item.desc}</Text>
                {item.count > 0 ? <Text style={st.owned}>В инвентаре: {item.count} {item.unit}</Text> : <View style={{ height: 16 }} />}
                <PressableScale testID={`shop-buy-${item.id}`} onPress={() => buy(item.id)} style={[st.buy, { backgroundColor: can ? accent(item.color) : c.surfaceTertiary }]}>
                  <Text style={[st.buyText, { color: can ? "#0B0B0F" : c.muted }]}>{item.cost} оч.</Text>
                  <Icon name={can ? "plus" : "lock"} size={16} color={can ? "#0B0B0F" : c.muted} />
                </PressableScale>
              </View>
            </Animated.View>
          );
        })}
      </View>
      <Button testID="create-reward-button" variant="soft" icon="gift" label="Создать свою награду" onPress={() => openSheet({ type: "rewardEditor", item: newRewardDraft() })} full />
    </View>
  );
}

function InventoryList() {
  const st = useStyles();
  const inventory = useApp((s) => s.inventory);
  const items = useMemo(() => inventory.filter((i) => i.count > 0), [inventory]);
  return (
    <View>
      <SectionTitle eyebrow="ВАШИ РЕСУРСЫ" title="Инвентарь" text="Только уже купленные или полученные награды." />
      {items.length ? items.map((item, i) => (
        <Animated.View key={item.id} entering={FadeInDown.delay(i * 40)} style={st.invRow} testID={`inventory-item-${item.id}`}>
          <IconSlot icon={item.icon} color={item.color} />
          <View style={{ flex: 1 }}>
            <Text style={st.shopTitle}>{item.title}</Text>
            <Text style={st.shopDesc} numberOfLines={2}>{item.desc}</Text>
          </View>
          <View style={st.invRight}>
            <Text style={st.count} testID={`inventory-count-${item.id}`}>{item.count}<Text style={st.unit}> {item.unit}</Text></Text>
            {item.isFreeze ? <Text style={st.auto}>авто</Text> : <Button testID={`inventory-use-${item.id}`} small label={item.kind === "inv_hourly" ? "Списать 1ч" : "Использовать"} onPress={() => useItem(item.id)} />}
          </View>
        </Animated.View>
      )) : <Empty icon="chest" title="Инвентарь пуст" text="Сначала купите награду в Магазине или соберите цель в Копилке." />}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.surface },
  segWrap: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -spacing.xs, marginBottom: spacing.md },
  cell: { width: "50%", padding: spacing.xs },
  shopCard: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, borderWidth: 1, borderColor: c.surfaceTertiary, padding: spacing.md, gap: 6 },
  shopTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  edit: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  shopTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: c.onSurface },
  shopDesc: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: c.muted },
  owned: { fontFamily: fonts.semibold, fontSize: 11, color: c.success, height: 16 },
  buy: { height: 42, borderRadius: radius.pill, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 4 },
  buyText: { fontFamily: fonts.display, fontSize: 13 },
  invRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.surfaceTertiary, marginBottom: spacing.md },
  invRight: { alignItems: "flex-end", gap: 6 },
  count: { fontFamily: fonts.display, fontSize: 20, color: c.brandPrimary },
  unit: { fontFamily: fonts.medium, fontSize: 12, color: c.muted },
  auto: { fontFamily: fonts.semibold, fontSize: 11, color: c.info },
}));
