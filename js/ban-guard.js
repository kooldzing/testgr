(function () {
  // Ban system permanently disabled.
  try {
    localStorage.removeItem("mlp_dev_ban");
    sessionStorage.removeItem("mlp_dev_ban");
  } catch (e) {}
})();
