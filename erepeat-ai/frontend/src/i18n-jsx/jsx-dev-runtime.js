import * as R from 'react/jsx-dev-runtime';
import { tx } from './jsx-runtime.js';
export const Fragment = R.Fragment;
export const jsxDEV = (type, props, key, isStatic, source, self) => R.jsxDEV(type, typeof type === 'string' ? tx(props) : props, key, isStatic, source, self);
