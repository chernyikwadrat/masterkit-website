import { BrowserNewsAdminRepository } from '../../infrastructure/repositories/browser/news-repository.js';
import { mountNewsCms } from '../../presentation/pages/news-cms.js';

mountNewsCms(new BrowserNewsAdminRepository());
