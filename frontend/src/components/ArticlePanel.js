import React from 'react';

const ArticlePanel = ({ isVisible, article }) => {
  return (
    <div className={`article-panel ${!isVisible ? 'hidden' : ''}`}>
      <div className="article-content">
        <h2>{article.title}</h2>
        <div dangerouslySetInnerHTML={{ __html: article.content }} />
      </div>
    </div>
  );
};

export default ArticlePanel;
