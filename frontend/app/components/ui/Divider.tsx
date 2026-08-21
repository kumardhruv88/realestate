interface DividerProps {
  style?: React.CSSProperties;
}

export default function Divider({ style }: DividerProps) {
  return <hr className="divider" style={style} />;
}
