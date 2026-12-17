import React from 'react';

interface BookCoverProps {
  title: string;
  author: string;
  gradient: string;
  width?: number;
  height?: number;
  fontSize?: number;
}

export const BookCover: React.FC<BookCoverProps> = ({
  title,
  author,
  gradient,
  width = 112,
  height = 156,
  fontSize = 13,
}) => {
  return (
    <div
      className="book-cover"
      style={{
        width,
        height,
        background: gradient,
        flexShrink: 0,
      }}
    >
      <div className="book-cover-spine" />
      <div className="book-cover-title" style={{ fontSize }}>
        {title}
      </div>
      <div className="book-cover-author">{author}</div>
    </div>
  );
};
