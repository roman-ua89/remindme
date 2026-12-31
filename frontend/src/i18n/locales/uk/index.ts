import type en from '../en';
import about from './about.json';
import account from './account.json';
import activity from './activity.json';
import apiMessages from './apiMessages.json';
import auth from './auth.json';
import categories from './categories.json';
import common from './common.json';
import entities from './entities.json';
import feedback from './feedback.json';
import header from './header.json';
import home from './home.json';
import howItWorks from './howItWorks.json';
import language from './language.json';
import memory from './memory.json';
import mobilePlaceholder from './mobilePlaceholder.json';
import notFound from './notFound.json';
import onboarding from './onboarding.json';
import player from './player.json';
import shared from './shared.json';
import topics from './topics.json';

/** The Ukrainian `translation` namespace, with the same areas as en. `satisfies` makes a key missing from any area a type error. */
const uk = {
    about,
    account,
    activity,
    apiMessages,
    auth,
    categories,
    common,
    entities,
    feedback,
    header,
    home,
    howItWorks,
    language,
    memory,
    mobilePlaceholder,
    notFound,
    onboarding,
    player,
    shared,
    topics,
} satisfies typeof en;

export default uk;
