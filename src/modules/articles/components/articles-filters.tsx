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
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
      <Tabs value={scope} onValueChange={(value) => onScopeChange(value as ArticleScope)}>
        <TabsList variant="line" aria-label="Filter articles by access" className="h-10 gap-5">
          {SCOPES.map((value) => (
            <TabsTrigger key={value} value={value} className="text-ui h-10 px-0 font-medium">
              {SCOPE_LABELS[value]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
        <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
          <SearchIcon
            aria-hidden="true"
            className="text-ash pointer-events-none absolute top-3 left-3 size-4"
          />
          <Input
            type="search"
            name="article-search"
            aria-label="Search articles"
            placeholder="Search articles…"
            spellCheck={false}
            autoComplete="off"
            className="text-body pl-10"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="lg" />}>
            <ArrowDownUpIcon aria-hidden="true" />
            {SORT_LABELS[sort]}
            <ChevronDownIcon aria-hidden="true" className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={(value) => onSortChange(value as ArticleSort)}
            >
              {/* GroupLabel must live inside the group it labels — see DropdownMenuLabel. */}
              <DropdownMenuLabel>Sort by</DropdownMenuLabel>
              {SORTS.map((value) => (
                <DropdownMenuRadioItem key={value} value={value} closeOnClick>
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
