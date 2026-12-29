import { initAnimations } from './animations';
import { initPanelTransitions } from './panel-transitions';
import { initPrefetch } from './prefetch';
import { initSkillLabels } from './skill-labels';
import { initSkillsShelf } from './skills-shelf';
import { initThemeToggle } from './theme';
import { initCopyEmail } from './ui/copy-email';

initThemeToggle();
initPanelTransitions();
initAnimations();
initPrefetch();
initSkillsShelf();
initSkillLabels();
initCopyEmail();
