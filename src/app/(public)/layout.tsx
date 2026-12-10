import HeaderPublic from "@/components/HeaderPublic";
import FooterPublic from "@/components/FooterPublic";
import MobileBottomBar from "@/components/MobileBottomBar";
import WelcomePopup from "@/components/WelcomePopup";
import { hasArtists } from "./artists/artists";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HeaderPublic showArtists={hasArtists} />
      <main className="min-h-screen pb-16 lg:pb-0 overflow-x-clip">{children}</main>
      <FooterPublic />
      <MobileBottomBar />
      <WelcomePopup />
    </>
  );
}
