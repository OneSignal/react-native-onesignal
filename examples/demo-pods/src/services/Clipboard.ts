import { TurboModuleRegistry, type TurboModule } from 'react-native';

// Core's Clipboard wrapper is deprecated in favor of @react-native-clipboard/clipboard, but its
// native module still ships. Calling the module directly avoids the deprecation warning and
// keeps the demo free of another native dependency.
interface Spec extends TurboModule {
  setString(content: string): void;
}

const NativeClipboard = TurboModuleRegistry.get<Spec>('Clipboard');

export function copyToClipboard(content: string): void {
  NativeClipboard?.setString(content);
}
