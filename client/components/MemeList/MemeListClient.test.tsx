import type { ImgHTMLAttributes } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useInfiniteMemes } from "@/hooks/useInfiniteMemes";
import { MemeListClient } from "./clientComponents";
import type { Meme, PageResponse } from "@/lib/types";

vi.mock("next/image", () => ({
  default: ({
    alt = "",
    fill,
    priority,
    unoptimized,
    ...props
  }: ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    priority?: boolean;
    unoptimized?: boolean;
  }) => {
    void fill;
    void priority;
    void unoptimized;

    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt} {...props} />;
  },
}));

const drakeMeme = {
  id: "imgflip-30b1gx",
  name: "Drake Hotline Bling",
  url: "https://i.imgflip.com/30b1gx.jpg",
};
const catMeme = {
  id: "imgflip-cat",
  name: "Cat typing",
  url: "https://i.imgflip.com/cat.jpg",
};
const dogMeme = {
  id: "imgflip-dog",
  name: "Dog working",
  url: "https://i.imgflip.com/dog.jpg",
};

const createPage = (
  items: Meme[],
  overrides: Partial<PageResponse<Meme>> = {},
): PageResponse<Meme> => ({
  items,
  limit: 10,
  total: items.length,
  hasMore: false,
  nextCursor: items.at(-1)?.id ?? null,
  ...overrides,
});

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const renderList = (
  props: {
    initialPage?: PageResponse<Meme> | null;
    initialErrorMessage?: string | null;
  } = {},
) => {
  const initialPage =
    props.initialPage === undefined
      ? createPage([drakeMeme])
      : props.initialPage;
  const initialErrorMessage =
    props.initialErrorMessage === undefined ? null : props.initialErrorMessage;

  return render(
    <MemeListClient
      initialLanguage="en"
      initialPage={initialPage}
      initialErrorMessage={initialErrorMessage}
    />,
  );
};

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin = "0px";
  readonly thresholds = [];

  disconnect = vi.fn();
  observe = vi.fn();
  takeRecords = vi.fn(() => []);
  unobserve = vi.fn();
}

function InfiniteMemesHarness({ searchQuery }: { searchQuery: string }) {
  const { items } = useInfiniteMemes({
    initialPage: createPage([drakeMeme]),
    searchQuery,
  });

  return (
    <ul>
      {items.map((meme) => (
        <li key={meme.id}>{meme.name}</li>
      ))}
    </ul>
  );
}

describe("MemeListClient", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    document.cookie = "memes-app-language=en; Path=/";
    window.localStorage.clear();
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows loading while fetching the first page, then renders memes", async () => {
    let resolveFetch: (response: Response) => void = () => {};
    fetchMock.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveFetch = resolve;
      }),
    );

    renderList({ initialPage: null });

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Loading memes",
    );

    resolveFetch(jsonResponse(createPage([catMeme])));

    expect(await screen.findByText(catMeme.name)).toBeInTheDocument();
  });

  it("searches on the server instead of filtering only loaded memes", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(createPage([catMeme])));
    const user = userEvent.setup();

    renderList({ initialPage: createPage([drakeMeme]) });

    await user.type(screen.getByPlaceholderText("Search by name"), "cat");

    expect(await screen.findByText(catMeme.name)).toBeInTheDocument();
    expect(screen.queryByText(drakeMeme.name)).not.toBeInTheDocument();

    await waitFor(() => {
      const requestedUrl = fetchMock.mock.calls[0]?.[0];
      expect(String(requestedUrl)).toContain("search=cat");
    });
  });

  it("ignores aborted search responses that resolve after a newer search", async () => {
    const pendingFetches: Array<(response: Response) => void> = [];
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          pendingFetches.push(resolve);
        }),
    );

    const { rerender } = render(<InfiniteMemesHarness searchQuery="" />);

    expect(screen.getByText(drakeMeme.name)).toBeInTheDocument();

    rerender(<InfiniteMemesHarness searchQuery="cat" />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    rerender(<InfiniteMemesHarness searchQuery="dog" />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    const firstRequestOptions = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(firstRequestOptions.signal).toMatchObject({ aborted: true });

    await act(async () => {
      pendingFetches[1]?.(jsonResponse(createPage([dogMeme])));
    });

    expect(await screen.findByText(dogMeme.name)).toBeInTheDocument();

    await act(async () => {
      pendingFetches[0]?.(jsonResponse(createPage([catMeme])));
    });

    expect(screen.getByText(dogMeme.name)).toBeInTheDocument();
    expect(screen.queryByText(catMeme.name)).not.toBeInTheDocument();
  });

  it("shows an empty state when no memes are available", () => {
    renderList({ initialPage: createPage([]) });

    expect(screen.getByText("No memes available.")).toBeInTheDocument();
  });

  it("shows an image fallback when a meme image fails", () => {
    renderList();

    fireEvent.error(screen.getByAltText(drakeMeme.name));

    expect(screen.getByText("Image unavailable")).toBeInTheDocument();
  });

  it("loads the next page from the manual load more button", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    fetchMock.mockResolvedValueOnce(jsonResponse(createPage([catMeme])));
    const user = userEvent.setup();

    renderList({
      initialPage: createPage([drakeMeme], {
        total: 2,
        hasMore: true,
        nextCursor: "cursor-1",
      }),
    });

    await user.click(screen.getByRole("button", { name: "Load more" }));

    expect(await screen.findByText(catMeme.name)).toBeInTheDocument();
    await waitFor(() => {
      const requestedUrl = fetchMock.mock.calls[0]?.[0];
      expect(String(requestedUrl)).toContain("cursor=cursor-1");
    });
  });

  it("uses automatic loading without a manual load more button when IntersectionObserver is supported", async () => {
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    renderList({
      initialPage: createPage([drakeMeme], {
        total: 2,
        hasMore: true,
        nextCursor: "cursor-1",
      }),
    });

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Load more" }),
      ).not.toBeInTheDocument();
    });
  });

  it("shows a retry control when manual page loading fails", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ message: "failure" }, 500))
      .mockResolvedValueOnce(jsonResponse(createPage([catMeme])));
    const user = userEvent.setup();

    renderList({
      initialPage: createPage([drakeMeme], {
        total: 2,
        hasMore: true,
        nextCursor: "cursor-1",
      }),
    });

    await user.click(screen.getByRole("button", { name: "Load more" }));

    expect(
      await screen.findByText("Request failed with status 500."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText(catMeme.name)).toBeInTheDocument();
  });

  it("saves an edited meme name", async () => {
    const updatedMeme = { ...drakeMeme, name: "Updated Drake" };
    fetchMock.mockResolvedValueOnce(jsonResponse(updatedMeme));
    const user = userEvent.setup();

    renderList();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), updatedMeme.name);
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(updatedMeme.name)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: "/api/memes/imgflip-30b1gx",
      }),
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ name: updatedMeme.name }),
      }),
    );
  });

  it("keeps the modal open and shows API errors when save fails", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: "failure" }, 500));
    const user = userEvent.setup();

    renderList();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Broken save");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("Request failed with status 500."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveAttribute(
      "aria-errormessage",
      "edit-meme-error",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Close dialog" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("locks background scroll and restores focus when cancel closes the modal", async () => {
    const user = userEvent.setup();

    renderList();

    const editButton = screen.getByRole("button", { name: "Edit" });
    await user.click(editButton);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    expect(document.body.style.position).toBe("fixed");

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(document.body.style.overflow).toBe("");
    expect(document.body.style.position).toBe("");
    expect(editButton).toHaveFocus();
  });

  it("closes the modal from the dedicated close dialog button", async () => {
    const user = userEvent.setup();

    renderList();

    const editButton = screen.getByRole("button", { name: "Edit" });
    await user.click(editButton);

    await user.click(screen.getByRole("button", { name: "Close dialog" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(editButton).toHaveFocus();
  });

  it("closes the modal with Escape and restores focus", async () => {
    const user = userEvent.setup();

    renderList();

    const editButton = screen.getByRole("button", { name: "Edit" });
    await user.click(editButton);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(editButton).toHaveFocus();
  });

  it("switches language and document direction", async () => {
    const user = userEvent.setup();

    renderList();

    await user.click(screen.getByRole("button", { name: "עברית" }));

    expect(screen.getByPlaceholderText("חיפוש לפי שם")).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute("dir", "rtl");
  });
});
