import postcssGlobalData from '@csstools/postcss-global-data';
import postcssCustomMedia from 'postcss-custom-media';

// Make the breakpoint tokens available to every stylesheet, including
// component <style> blocks, then compile @custom-media to plain queries.
export default {
  plugins: [
    postcssGlobalData({ files: ['./src/styles/tokens/breakpoints.css'] }),
    postcssCustomMedia(),
  ],
};
