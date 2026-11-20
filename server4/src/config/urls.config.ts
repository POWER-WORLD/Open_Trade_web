import { rawEnv } from './env';

export const urlsConfig = {
  frontend: {
    seller: rawEnv.SELLER_FRONTEND_URL,
    buyer: rawEnv.BUYER_FRONTEND_URL,
    delivery: rawEnv.DELIVERY_FRONTEND_URL,
    admin: rawEnv.ADMIN_FRONTEND_URL,
  },
  backend: {
    seller: rawEnv.SELLER_BACKEND_URL,
    buyer: rawEnv.BUYER_BACKEND_URL,
    delivery: rawEnv.DELIVERY_BACKEND_URL,
    admin: rawEnv.ADMIN_BACKEND_URL,
  },
  production: {
    frontend: {
      buyer: 'https://openedtrade.vercel.app',
      seller: 'https://openedtradeseller.vercel.app',
      delivery: 'https://openedtradedeliver.vercel.app',
      admin: 'https://openedtradeadmin.vercel.app',
    },
    backend: {
      buyer: 'https://open-trade-web2.vercel.app',
      seller: 'https://open-trade-web1.vercel.app',
      delivery: 'https://open-trade-web3.vercel.app',
      admin: 'https://open-trade-web4.vercel.app',
    },
    domains: {
      buyer: ['https://openedtrade.com', 'https://openedtrade.in'],
      seller: ['https://seller.openedtrade.com', 'https://seller.openedtrade.in'],
      delivery: ['https://deliveryagent.openedtrade.com', 'https://deliveryagent.openedtrade.in'],
      service: ['https://serviceexecuter.openedtrade.com', 'https://serviceexecuter.openedtrade.in'],
    },
  },
  social: {
    instagram: 'https://www.instagram.com/openedtrade/',
    facebook: 'https://www.facebook.com/openedtrade/',
    linkedin: 'https://www.linkedin.com/company/openedtrade/',
    twitter: 'https://x.com/Openedtradein/',
    youtube: 'https://www.youtube.com/@Openedtrade',
  },
};

export type UrlsConfig = typeof urlsConfig;
export default urlsConfig;
