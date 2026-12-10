package com.codewave.userservice.testRepos;

import com.codewave.userservice.entity.UserPreferences;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserPreferenceTestRepository extends JpaRepository<UserPreferences, Long> {
}
