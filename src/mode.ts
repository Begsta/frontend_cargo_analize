export const pages = import.meta.env.MODE === 'pages';
export const allowFallback = import.meta.env.MODE === 'development'
  || import.meta.env.MODE === 'test';
