import { Scenes } from 'telegraf';

export interface ContactWizardState {
  name?: string;
  address?: string;
  phone?: string;
  additionalPhone?: string | null;
}

/**
 * Context used in regular @Update() handlers.
 * Includes scene capability so @Action handlers can call ctx.scene.enter().
 */
export type BotContext = Scenes.SceneContext;

/**
 * Context used inside @Wizard() scenes.
 * Intersection narrows wizard.state to ContactWizardState.
 */
export type ContactWizardCtx = Scenes.WizardContext & {
  wizard: { state: ContactWizardState; next: () => void; cursor: number };
};
