import { getSiteApplication } from '../site-application.js';
import { mountDealers } from '../../presentation/pages/dealers.js';

const { dealers } = getSiteApplication();
mountDealers(await dealers.getDirectory());
