const canAccessPage = (creator, userId) => {
  if (!creator) {
    return true;
  }

  return creator.toString() === userId;
};

module.exports = canAccessPage;
