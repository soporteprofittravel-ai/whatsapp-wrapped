import { useEffect, useState } from 'react';
import type { ChatAnalytics } from './types/chat';
import type { AppConfig } from './types/supabase';
import { DEFAULT_APP_CONFIG, fetchAppConfig } from './lib/supabase';
import { extractTextFromFile, parseWhatsAppText } from './lib/chatParser';
import { analyzeChatMessages } from './lib/chatAnalytics';
import { DEMO_CHAT_FILENAME, generateDemoChatText } from './lib/demoChat';
import { getStoredUnlockedCode } from './lib/unlockStorage';
import { LandingView } from './components/LandingView';
import { StoriesViewer } from './components/StoriesViewer';
import { ExportGuideModal } from './components/ExportGuideModal';
import { PaymentModal } from './components/PaymentModal';
import { AdminPanel } from './components/AdminPanel';

function isAdminPath(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export function App() {
  const [adminRoute, setAdminRoute] = useState<boolean>(() => isAdminPath());
  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);

  const [analytics, setAnalytics] = useState<ChatAnalytics | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [unlockedCode, setUnlockedCode] = useState<string | null>(() =>
    getStoredUnlockedCode()
  );
  const [exportGuideOpen, setExportGuideOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentModalTab, setPaymentModalTab] = useState<'pay' | 'code'>('pay');

  const isPro = Boolean(unlockedCode);

  useEffect(() => {
    const onPopState = () => setAdminRoute(isAdminPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchAppConfig().then((cfg) => {
      if (active) setAppConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setAdminRoute(isAdminPath());
  };

  const handleFileSelected = async (file: File) => {
    setParseError(null);
    setParsing(true);
    try {
      const { text, fileName } = await extractTextFromFile(file);
      const messages = parseWhatsAppText(text);
      const result = analyzeChatMessages(messages, fileName);
      setIsDemo(false);
      setAnalytics(result);
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Error inesperado al leer el archivo. Intenta exportar el chat nuevamente.'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleTryDemo = () => {
    setParseError(null);
    const demoText = generateDemoChatText();
    const messages = parseWhatsAppText(demoText);
    const result = analyzeChatMessages(messages, DEMO_CHAT_FILENAME);
    setIsDemo(true);
    setAnalytics(result);
  };

  const openUnlockModal = (tab: 'pay' | 'code' = 'pay') => {
    setPaymentModalTab(tab);
    setPaymentModalOpen(true);
  };

  if (adminRoute) {
    return (
      <AdminPanel
        onBackToApp={() => navigateTo('/')}
        onConfigUpdated={(next) => setAppConfig(next)}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[#09090B] flex justify-center">
      {/* Contenedor vertical móvil-first (máx 430px centrado en escritorio) */}
      <div className="w-full max-w-[430px] min-h-[100dvh] bg-[#09090B] relative sm:border-x sm:border-white/[0.08] sm:shadow-[0_0_80px_rgba(139,92,246,0.12)]">
        {analytics ? (
          <StoriesViewer
            analytics={analytics}
            isPro={isPro}
            isDemo={isDemo}
            priceUsd={appConfig.price_usd}
            onExit={() => setAnalytics(null)}
            onOpenUnlockModal={openUnlockModal}
          />
        ) : (
          <LandingView
            onFileSelected={handleFileSelected}
            onTryDemo={handleTryDemo}
            onOpenExportGuide={() => setExportGuideOpen(true)}
            onOpenUnlockModal={openUnlockModal}
            isPro={isPro}
            unlockedCode={unlockedCode}
            isLoading={parsing}
            error={parseError}
          />
        )}
      </div>

      <ExportGuideModal
        open={exportGuideOpen}
        onClose={() => setExportGuideOpen(false)}
      />

      <PaymentModal
        open={paymentModalOpen}
        initialTab={paymentModalTab}
        config={appConfig}
        onClose={() => setPaymentModalOpen(false)}
        onUnlocked={(code) => setUnlockedCode(code)}
      />
    </div>
  );
}

export default App;
