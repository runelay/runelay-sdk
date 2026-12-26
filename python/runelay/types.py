from typing import Any, Generic, Literal, TypeAlias, TypedDict, TypeVar

T = TypeVar("T")

MemoryType = Literal["user", "feedback", "project", "reference"]
Visibility = Literal["shared", "private"]
HitKind = Literal["memory", "skill"]
BriefClient = Literal["claude", "codex", "grok", "cursor"]
BriefScope = Literal["full", "index"]
TypesLang = Literal["ts", "py"]
QueryValue: TypeAlias = str | int | bool | None


class Page(TypedDict, Generic[T]):
    items: list[T]
    total: int
    nextCursor: int | None


class Tool(TypedDict):
    name: str
    source: str
    tool: str
    description: str
    inputSchema: dict[str, Any]
    readOnly: bool


class ToolTypes(TypedDict):
    lang: TypesLang
    code: str
    tools: int


class MemoryListItem(TypedDict):
    slug: str
    name: str
    description: str
    type: MemoryType
    pinned: bool
    linkCount: int
    backlinkCount: int
    visibility: Visibility
    folderId: str | None
    updatedAt: str


class Memory(MemoryListItem):
    body: str
    links: list[str]
    backlinks: list[str]
    brokenLinks: list[str]
    receivedFrom: str | None
    createdAt: str


class SkillListItem(TypedDict):
    slug: str
    name: str
    description: str
    enabled: bool
    fileCount: int
    visibility: Visibility
    folderId: str | None
    updatedAt: str


class SkillFileRef(TypedDict):
    path: str
    size: int


class Skill(SkillListItem):
    body: str
    files: list[SkillFileRef]
    receivedFrom: str | None
    createdAt: str


class ContextHit(TypedDict):
    kind: HitKind
    slug: str
    name: str
    description: str
    snippet: str
    type: str | None
    folderId: str | None
    folder: str | None
    updatedAt: str


class ContextBrief(TypedDict):
    client: BriefClient
    markdown: str
    pinnedCount: int
    skillCount: int
