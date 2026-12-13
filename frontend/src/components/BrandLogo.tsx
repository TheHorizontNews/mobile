import { Image } from "expo-image";

const LOGO = require("../../assets/images/logo.png");

export function BrandLogo({ size = 42 }: { size?: number }) {
  return <Image source={LOGO} style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: "#000000" }} contentFit="cover" accessibilityLabel="Corewager" />;
}
