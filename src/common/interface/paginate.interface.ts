// This type describes the data returned from pagination.
export interface IPaginate<T> {
    count: number;
    limit: number;
    pages: number;
    currentPage: number;
    docs: T[]
}
