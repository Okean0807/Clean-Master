import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { Btn, Card, PageHeader } from './ui';

/** v1.26 (ClMa_030): einziger Ort für Einstellungen, Spielstände, Hauptmenü und Neustart. */
export default function MenuView() {
  const resetGame = useGameStore((s) => s.resetGame);
  const setDialog = useUiStore((s) => s.setDialog); const setScreen = useUiStore((s) => s.setScreen);
  const toMenu = () => { if (confirm('Zum Hauptmenü? Nicht gespeicherter Fortschritt (seit dem letzten Autosave) kann verloren gehen – das Spiel bleibt zum Weiterspielen erhalten.')) setScreen('title'); };
  return (
    <div className="space-y-4" data-testid="menu-page">
      <PageHeader title="☰ Menü" hint="Hier liegen Einstellungen, Spielstände, Hauptmenü und Neustart – nur an dieser Stelle.">Spiel verwalten</PageHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card title="⚙️ Einstellungen" subtitle="Schrift, Textgröße, Theme, Akzentfarbe, Spielhilfe und Tutorial.">
          <Btn onClick={() => setDialog('settings')} data-testid="menu-settings">Einstellungen öffnen</Btn>
        </Card>
        <Card title="💾 Spielstände" subtitle="Autosave, 4 Slots, JSON-Export und -Import.">
          <Btn onClick={() => setDialog('saves')} data-testid="menu-saves">Spielstände öffnen</Btn>
        </Card>
        <Card title="🏠 Hauptmenü" subtitle="Zurück zum Titelbildschirm. Das laufende Spiel bleibt zum Weiterspielen erhalten.">
          <Btn tone="ghost" onClick={toMenu} data-testid="menu-title">Zum Hauptmenü</Btn>
        </Card>
        <Card tone="red" title="🗑 Neu beginnen" subtitle="Löscht den aktuellen Spielstand und startet den Assistenten neu.">
          <Btn tone="danger" onClick={() => confirm('Spielstand löschen und neu beginnen?') && resetGame()} data-testid="menu-new">Neu beginnen</Btn>
        </Card>
      </div>
    </div>
  );
}
