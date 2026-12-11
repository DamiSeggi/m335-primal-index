# Primal-Index

Mobile Android-App (Ionic/Angular mit Capacitor) zur Bewertung von Lebensmitteln anhand ihres Verarbeitungsgrades. Produkte werden per Kamera-Barcode-Scan oder manueller EAN-Eingabe erfasst, die Daten stammen von Open Food Facts, und daraus wird lokal der **Primal-Index** (0–100 Punkte) berechnet.

**Autor:** Damian Segginger · Modul 335

## Inhaltsverzeichnis

- [Funktionen](#funktionen)
- [Technologien](#technologien)
- [Voraussetzungen](#voraussetzungen)
- [Schnellstart](#schnellstart)
- [Android-Emulator und Installation](#android-emulator-und-installation)
- [Konfiguration](#konfiguration)
- [Supabase-Datenbank](#supabase-datenbank)
- [Berechnung des Primal-Index](#berechnung-des-primal-index)
- [Verhalten offline](#verhalten-offline)
- [Projektstruktur](#projektstruktur)
- [Skripte](#skripte)
- [Fehlerbehebung](#fehlerbehebung)

## Funktionen

- **Scanner:** Barcode-Scan mit der Gerätekamera (MLKit, nur nativ) oder manuelle EAN-Eingabe. Der Suchen-Button ist nur bei vorhandener Eingabe aktiv. Manuell eingegebene Codes werden vor dem Abruf validiert (nur Ziffern, Länge 8/12/13, GS1-Prüfziffer); bei Fehlern erscheint eine konkrete Meldung direkt unter dem Eingabefeld und als Toast.
- **Produkt-Modal:** Anzeige von Score (farbkodiert grün/gelb/rot), Nutri-Score, Nährwerten pro 100 g/ml und Zusatzstoffen als Chips. Notizfeld zum Hinzufügen/Bearbeiten einer eigenen Notiz. Das **«X» oben rechts speichert und schliesst**, das **«✓» speichert ohne zu schliessen**.
- **History:** Liste aller gespeicherten Produkte mit Suche (Name, Notiz, Barcode), Sortierung nach Datum oder Score, Anzeige von Score, Nutri-Score, Notiz und Scan-Datum. Tippen auf einen Eintrag öffnet das Modal zur Notizbearbeitung. Löschen über das «X» mit Bestätigungsdialog.
- **Settings:** Anzeige des Netzwerkstatus (Online/Offline), manueller Dark-Mode-Schalter (wird lokal gespeichert), Anzeige und Löschen des lokalen Caches.

## Technologien

| Bereich | Technologie |
|---|---|
| UI | Ionic Angular 9 / Angular 22 (Standalone Components) |
| Native Plattform | Capacitor 9, Android SDK, Gradle |
| Barcode-Scan | `@capacitor-mlkit/barcode-scanning` |
| Netzwerkstatus | `@capacitor/network` |
| Lokaler Speicher | `@capacitor/preferences` |
| Produktdaten | Open Food Facts API |
| Datenbank | Supabase (`@supabase/supabase-js`) |

Android-Konfiguration: `minSdkVersion 26`, `compileSdkVersion`/`targetSdkVersion 37` (`android/variables.gradle`). Die App-ID lautet `ch.damiansegginger.primalindex` (`capacitor.config.ts`).

## Voraussetzungen

- Node.js und npm
- Git
- Android Studio inkl. Android SDK und einem Emulator (AVD), z. B. `Medium_Phone`
- JDK (wird über Android Studio bereitgestellt bzw. in `android/gradle.properties` über `org.gradle.java.home` festgelegt)

## Schnellstart

```bash
git clone https://github.com/DamiSeggi/m335-primal-index.git
cd m335-primal-index
npm install
```

### Im Browser testen

```bash
npm start
```

Hinweis: Der Kamera-Scan funktioniert nur nativ auf Android/iOS. Im Browser steht nur die manuelle EAN-Eingabe zur Verfügung.

### Android-Build erstellen und installieren

```bash
npm run build && npx cap sync android
cd android && ./gradlew installDebug
```

## Android-Emulator und Installation

Emulator starten (Pfad kann je nach System abweichen):

```bash
~/Library/Android/sdk/emulator/emulator -avd Medium_Phone &
```

Wenn der Emulator gestartet ist, die App bauen, synchronisieren und installieren:

```bash
npm run build && npx cap sync android && (cd android && ./gradlew installDebug)
```

Danach die App im Emulator öffnen (App-Name: `primal-index`). Alternativ in Android Studio über **Run** starten oder ein APK über **Build > Build APK(s)** erstellen.

## Konfiguration

Die Supabase-Zugangsdaten stehen in `src/environments/environment.ts`:

```ts
export const environment = {
  production: false,
  supabaseUrl: '<SUPABASE_URL>',
  supabaseAnonKey: '<SUPABASE_PUBLISHABLE_KEY>',
};
```

Der Key ist ein Publishable Key und wird vom Client verwendet. Der Zugriff sollte in Supabase über Row Level Security geregelt sein.

## Supabase-Datenbank

Die App speichert gescannte Produkte in der Tabelle `scanned_products`. Schema:

| Spalte | Typ | Notizen |
|---|---|---|
| `id` | `uuid` | Primary Key, Default `gen_random_uuid()` |
| `barcode` | `text` | nicht null |
| `product_name` | `text` | nicht null |
| `brand` | `text` | nullable |
| `score` | `integer` | nicht null |
| `rating_level` | `text` | `good` / `medium` / `poor` |
| `nutriscore_grade` | `text` | nullable |
| `additives_count` | `integer` | Default `0` |
| `additives_tags` | `jsonb` | Zusatzstoff-Namen, Default `'[]'::jsonb` |
| `nutrition_json` | `jsonb` | Nährwerte |
| `user_note` | `text` | eigene Notiz |
| `created_at` | `timestamptz` | nicht null, Default `now()` |

## Berechnung des Primal-Index

Berechnung in `src/app/services/primal-index.service.ts`, Basis 100 Punkte, Abzüge pro 100 g/ml:

| Faktor | Abzug |
|---|---|
| Zucker (`sugars_100g` × 2,5) | max. −45 |
| Gesättigte Fettsäuren (`saturated-fat_100g` × 5) | max. −30 |
| Salz (`salt_100g` × 15) | max. −25 |
| Energiedichte ab 100 kcal (`(energy-kcal_100g − 100) / 18`) | max. −20 |
| Zusatzstoffe | −12 pro Zusatzstoff, max. −40 |
| NOVA-Gruppe | −10 (2), −20 (3), −35 (4) |
| Nutri-Score | −8 (C), −18 (D), −28 (E) |

Der Wert wird auf 0–100 begrenzt und gerundet: **75–100 = `good`**, **45–74 = `medium`**, **0–44 = `poor`**. Liegen keine Nährwertdaten vor, wird ein Fallback von **50 Punkten (`medium`)** zurückgegeben.

## Verhalten offline

- **Scannen:** Ohne Internet wird die Produktabfrage blockiert (Hinweis per Toast), da die Daten von Open Food Facts geladen werden.
- **History:** Online werden die Daten aus Supabase geladen und im lokalen Cache gesichert. Offline oder bei einem Fehler wird der lokale Cache verwendet.
- **Speichern im Modal:** Offline wird kein Supabase-Aufruf versucht; Produkt bzw. Notiz werden nur lokal im Cache gespeichert (Toast: «Offline: Nur lokal im Cache gespeichert.»).
- **Löschen:** Online wird der Eintrag in Supabase und im Cache entfernt. Offline wird nur lokal gelöscht; der Eintrag kann beim nächsten Online-Abgleich wieder erscheinen, da keine Sync-Queue vorhanden ist.

## Projektstruktur

```text
src/
  app/
    pages/
      scan/        Startseite: Kamera-Scan und manuelle EAN-Eingabe
      history/     Verlauf, Suche, Sortierung, Löschen
      settings/    Dark Mode, Netzwerkstatus, Cache-Verwaltung
    modals/
      product-check/  Produktdetails, Score, Nährwerte, Zusatzstoffe, Notiz
    services/
      primal-index.service.ts     Berechnung des Primal-Index
      open-food-facts.service.ts  Abruf der Produktdaten
      supabase.service.ts         CRUD auf scanned_products
      storage.service.ts          Lokaler Cache und Dark-Mode (Preferences)
      network.service.ts          Online-Status (Signal)
    models/
      product.model.ts            Typen (ScannedProduct, NutritionData, ...)
    utils/
      ean-validator.ts            EAN-Validierung inkl. GS1-Prüfziffer
      nutriscore.ts               Nutri-Score-Gültigkeit und Farben
    tabs/          Bottom-Tab-Bar (Settings, Scanner, History)
  environments/    Supabase-Konfiguration
android/           Native Android-Anwendung (Capacitor/Gradle)
```

## Skripte

| Befehl | Beschreibung |
|---|---|
| `npm start` | Entwicklungsserver im Browser (`ng serve`) |
| `npm run build` | Produktions-Build nach `www/` |
| `npm run watch` | Build mit File-Watching (Development) |
| `npm test` | Tests ausführen (`ng test`) |
| `npm run lint` | ESLint ausführen |

## Fehlerbehebung

- **«Kamera-Scan nur auf Android/iOS verfügbar»:** Erwartet im Browser. Die App nativ im Emulator oder auf einem Gerät starten oder die manuelle EAN-Eingabe verwenden.
- **Emulator wird nicht gefunden:** Pfad zum SDK prüfen bzw. `adb devices` ausführen (das `platform-tools`-Verzeichnis muss im `PATH` sein oder mit vollem Pfad aufgerufen werden).
- **Warnung «exceeded maximum budget» beim Build:** Bekannte SCSS-Budget-Warnung der Scan- und History-Page; der Build ist trotzdem erfolgreich.
