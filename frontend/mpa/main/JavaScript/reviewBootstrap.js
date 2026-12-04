/* The review controller resolves task and case URLs once, without changing the selected document. */
(() => {
  const script = document.createElement('script');
  script.src = '../../../JavaScript/manualReview.js?v=20261128-review-navigation3';
  document.body.append(script);
})();
