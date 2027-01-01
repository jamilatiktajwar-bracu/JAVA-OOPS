package io.storyspace.engagement;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface VideoCommentRepository extends JpaRepository<VideoComment, UUID> {
    List<VideoComment> findByVideo_IdAndStatusOrderByCreatedAtDesc(
            UUID videoId, VideoComment.Status status);

    /** Top-level comments only; replies list under their parent. */
    List<VideoComment> findByVideo_IdAndStatusAndParentIsNullOrderByCreatedAtDesc(
            UUID videoId, VideoComment.Status status);

    /** Replies read oldest-first, like a conversation. */
    List<VideoComment> findByParent_IdAndStatusOrderByCreatedAtAsc(
            UUID parentId, VideoComment.Status status);

    List<VideoComment> findByParent_Id(UUID parentId);

    List<VideoComment> findByVideo_IdAndPinnedAtIsNotNull(UUID videoId);

    long countByVideo_IdAndStatus(UUID videoId, VideoComment.Status status);

    long countByParent_IdAndStatus(UUID parentId, VideoComment.Status status);

    /** Visible reply counts for a page of parents, in one query. */
    @Query("select c.parent.id, count(c) from VideoComment c "
            + "where c.parent.id in :parentIds and c.status = :status "
            + "group by c.parent.id")
    List<Object[]> countRepliesByParentIds(
            @Param("parentIds") Collection<UUID> parentIds,
            @Param("status") VideoComment.Status status);
}
