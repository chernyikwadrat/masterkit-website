import { getSiteApplication } from '../site-application.js';
import { mountAbout } from '../../presentation/pages/about.js';
import { marketplaceDescription } from '../../config/dealers.js';

const { dealers } = getSiteApplication();
mountAbout(await dealers.getPartnerCards(marketplaceDescription));
