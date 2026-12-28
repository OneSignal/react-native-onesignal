import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  getString(key: string): string | null;
  setString(key: string, value: string | null): void;
}

export default TurboModuleRegistry.get<Spec>('DemoStorage');
