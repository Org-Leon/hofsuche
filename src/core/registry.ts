import type { AppModule } from './types';

let registeredModules: AppModule[] = [];

export function registerModules(modules: readonly AppModule[]): readonly AppModule[] {
  registeredModules = [...modules].sort((a, b) => a.order - b.order);
  return registeredModules;
}

export function getRegisteredModules(): readonly AppModule[] {
  return registeredModules;
}

export function getModuleById(id: string): AppModule | undefined {
  return registeredModules.find((m) => m.id === id);
}
