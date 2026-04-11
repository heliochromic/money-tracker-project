type AsideCardItem = {
  id: string;
  type: "card";
  label?: string;
  title: string;
  body: string;
  href?: string;
};

type AsideChatMessage = {
  id: string;
  author: string;
  text: string;
};

type AsideChatItem = {
  id: string;
  type: "chat";
  title: string;
  messages: AsideChatMessage[];
};

type AsideDropdownItem = {
  id: string;
  type: "dropdown";
  title: string;
  value: string;
  options: string[];
};

export type AsideItem = AsideCardItem | AsideChatItem | AsideDropdownItem;

type AsideProps = {
  items: AsideItem[];
};

export function Aside({ items }: AsideProps) {
  return (
    <div className="stack">
      {items.map((item) => {
        switch (item.type) {
          case "card":
            return <AsideCard key={item.id} {...item} />;
          case "chat":
            return <AsideChat key={item.id} {...item} />;
          case "dropdown":
            return <AsideDropdown key={item.id} {...item} />;
        }
      })}
    </div>
  );
}

function AsideCard({ label, title, body, href }: AsideCardItem) {
  return (
    <section className="aside-card">
      {label ? <p className="section-label">{label}</p> : null}
      <h2>{title}</h2>
      {href ? (
        <p>
          <a href={href} rel="noreferrer" target="_blank">
            {body}
          </a>
        </p>
      ) : (
        <p>{body}</p>
      )}
    </section>
  );
}

function AsideChat({ title, messages }: AsideChatItem) {
  return (
    <section className="aside-card aside-chat">
      <p className="section-label">Chat</p>
      <h2>{title}</h2>
      <div className="aside-chat-list">
        {messages.map((message) => (
          <article className="aside-chat-message" key={message.id}>
            <strong>{message.author}</strong>
            <p>{message.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function AsideDropdown({ title, value, options }: AsideDropdownItem) {
  return (
    <section className="aside-card aside-dropdown">
      <p className="section-label">Filter</p>
      <h2>{title}</h2>
      <div className="aside-dropdown-value">{value}</div>
      <div className="aside-chip-row">
        {options.map((option) => (
          <span className={option === value ? "aside-chip active" : "aside-chip"} key={option}>
            {option}
          </span>
        ))}
      </div>
    </section>
  );
}
