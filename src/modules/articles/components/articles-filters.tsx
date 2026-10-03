"use client";

import { ArrowDownUpIcon, ChevronDownIcon, SearchIcon } from "lucide-react";

import { Button } from "@/common-components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/common-components/ui/dropdown-menu";
import { Input } from "@/common-components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/common-components/ui/tabs";

import { SCOPE_LABELS, SORT_LABELS } from "../utils/query-articles";
import type { ArticleScope, ArticleSort } from "../types";

type ArticlesFiltersProps = {
  scope: ArticleScope;
  onScopeChange: (scope: ArticleScope) => void;
  search: string;
  onSearchChange: (search: string) => void;
  sort: ArticleSort;
  onSortChange: (sort: ArticleSort) => void;
};

const SCOPES: ArticleScope[] = ["all", "mine", "shared"];
const SORTS: ArticleSort[] = ["updated", "title", "created"];

function ArticlesFilters({
  scope,
  onScopeChange,
  search,
  onSearchChange,
  sort,
  onSortChange,
}: ArticlesFiltersProps) {
  return (
    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
      <Tabs value={scope} onValueChange={(value) => onScopeChange(value as ArticleScope)}>
        <TabsList aria-label="Filter articles by access">
          {SCOPES.map((value) => (
            <TabsTrigger key={value} value={value}>
              {SCOPE_LABELS[value]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
        <div className="relative min-w-0 flex-1 sm:w-60 sm:flex-none">
          <SearchIcon
            aria-hidden="true"
            className="text-ash pointer-events-none absolute top-2.5 left-2.5 size-3.5"
          />
          <Input
            size="sm"
            type="search"
            name="article-search"
            aria-label="Search articles"
            placeholder="Search articles…"
            spellCheck={false}
            autoComplete="off"
            className="pl-8"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            <ArrowDownUpIcon aria-hidden="true" />
            {SORT_LABELS[sort]}
            <ChevronDownIcon aria-hidden="true" className="size-2.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-45">
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={(value) => onSortChange(value as ArticleSort)}
            >
              {/* GroupLabel must live inside the group it labels — see DropdownMenuLabel. */}
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              {SORTS.map((value) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  {SORT_LABELS[value]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export { ArticlesFilters };
